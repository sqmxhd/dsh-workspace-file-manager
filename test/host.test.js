import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readdir, readFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname, basename, sep } from 'node:path'
import { apply } from '../index.js'

test('owner route and agent tool share workspace state and respect stale views', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-file-manager-test-'))
  t.after(async () => {
    assert.equal(dirname(root), tmpdir())
    assert.ok(basename(root).startsWith('dsh-file-manager-test-'))
    await rm(root, { recursive: true, force: true })
  })
  let route, tool, cwd = root, mode = 'danger-full-access'
  const agent = { id: 'workspace-test', session: {} }
  const ctx = {
    connection: { fetch: { register(def) { route = def } } },
    sessionController: { async resolveAgent(id) { return id === agent.id ? {agent} : {} } },
    workingDirectory: { async ensure() { return cwd } },
    sandboxPolicy: { resolve() { return {mode} } },
    tools: { register(def) { tool = def } }
  }
  apply(ctx)
  const post = (request, key) => route.fetch(new Request('http://localhost' + route.path, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(key && {'X-Workspace-Key': key}) },
    body: JSON.stringify({sessionId: agent.id, request})
  }))
  const list = await post({op: 'list', path: ''})
  assert.equal(list.status, 200)
  const listing = await list.json()
  assert.equal(listing.root, root)
  assert.equal(listing.separator, sep)
  const key = list.headers.get('X-Workspace-Key')
  assert.ok(key)
  const hidden = { op: 'create', path: '.private.md', text: '' }
  assert.equal((await post(hidden, key)).status, 200)
  const query = { op: 'search', path: '', query: 'private' }
  const search = await (await post(query, key)).json()
  assert.equal(search.root, root)
  assert.equal(search.separator, sep)
  assert.deepEqual(search.entries, [])
  assert.equal((await (await post({...query, showHidden: true}, key)).json()).entries[0].name, hidden.path)
  const create = {op: 'create', path: '文档.md', text: 'A\r\nB'}
  assert.equal((await post(create)).status, 409)
  assert.equal((await post(create, key)).status, 200)
  assert.match((await (await post(create, key)).json()).error, /目标已存在/)
  const file = await tool.execute({op: 'read', path: create.path}, {agent})
  assert.equal(file.text, create.text)
  const write = {...create, op: 'write', version: file.version, text: 'updated'}
  assert.equal((await post(write, key)).status, 200)
  assert.notEqual((await post({...write, text: 'stale'}, key)).status, 200)
  await tool.execute({op: 'mkdir', path: 'docs'}, {agent})
  const upload = (name, body, path = 'docs', headers = {}, signal) => route.fetch(new Request('http://localhost' + route.path, {
    method: 'POST', body, duplex: 'half', signal, headers: {
      'Content-Type': 'application/octet-stream', 'X-Workspace-Key': key,
      'X-Upload-Meta': encodeURIComponent(JSON.stringify({sessionId: agent.id, path, name})), ...headers
    }
  }))
  await t.test('raw HTTP uploads preserve bytes and never overwrite existing files', async () => {
    assert.ok(!tool.parameters.properties.op.enum.includes('upload'))
    assert.equal((await post({op:'upload', path:'docs', name:'fake'}, key)).status, 415)
    const name = '测试 #100%.bin'
    const bytes = Buffer.from([0, 255, 1, 2, 3])
    const response = await upload(name, new File([bytes], name))
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {path:`docs/${name}`, size:bytes.length})
    const duplicate = await upload(name, 'changed')
    assert.equal(duplicate.status, 409)
    assert.equal((await duplicate.json()).code, 'EEXIST')
    assert.deepEqual(await readFile(join(root, 'docs', name)), bytes)
    assert.equal((await upload('empty', new File([], 'empty'), '')).status, 200)
    assert.equal((await readFile(join(root, 'empty'))).length, 0)
    await tool.execute({op:'delete', path:`docs/${name}`}, {agent})
  })
  await t.test('uploads enforce workspace, permissions, and a single safe filename', async () => {
    mode = 'read-only'
    assert.equal((await upload('blocked', 'x')).status, 403)
    mode = 'workspace-write'
    assert.equal((await upload('blocked', 'x', '', {'X-Workspace-Key':''})).status, 409)
    assert.equal((await upload('blocked', 'x', '', {'X-Upload-Meta':'%xy'})).status, 400)
    for (const name of ['..', '.', '', '  ', 'a/b', 'a\\b', 'a\0', 'a\n', null]) {
      assert.equal((await upload(name, 'x')).status, 400)
    }
    assert.equal((await upload('blocked', 'x', '..')).status, 400)
    if (process.platform !== 'win32') {
      await symlink('docs', join(root, 'linked'))
      assert.equal((await upload('blocked', 'x', 'linked')).status, 400)
      assert.equal((await upload('linked', 'x', '')).status, 409)
    }
    mode = 'danger-full-access'
    assert.deepEqual(await readdir(join(root, 'docs')), [])
  })
  await t.test('workspace and permissions are rechecked before publishing uploads', async () => {
    const stream = change => new ReadableStream({pull(c) {
      c.enqueue(new Uint8Array([1, 2]))
      change()
      c.close()
    }}, {highWaterMark:0})
    assert.equal((await upload('old', stream(() => { cwd = join(root, 'docs') }))).status, 409)
    cwd = root
    assert.equal((await upload('locked', stream(() => { mode = 'read-only' }))).status, 403)
    mode = 'danger-full-access'
    assert.deepEqual(await readdir(join(root, 'docs')), [])
  })
  await t.test('download preserves bytes and names, including search results and read-only sessions', async () => {
    assert.ok(!tool.parameters.properties.op.enum.includes('download'))
    const name = "文件 #'100%.bin"
    const bytes = Buffer.alloc(4 * 1024 * 1024 + 3, 0xff)
    bytes[0] = 0
    assert.equal((await upload(name, bytes)).status, 200)
    const { entries } = await (await post({op:'search', path:'', query:name}, key)).json()
    const request = {op:'download', path:entries[0].path}
    assert.equal((await post(request)).status, 409)
    assert.equal((await post(request, 'stale')).status, 409)
    mode = 'read-only'
    try {
      const response = await post(request, key)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'application/octet-stream')
      assert.equal(response.headers.get('content-length'), String(bytes.length))
      assert.equal(response.headers.get('content-disposition'), `attachment; filename*=UTF-8''${encodeURIComponent(name).replace("'", '%27')}`)
      assert.equal(response.headers.get('x-workspace-read-only'), '1')
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
      const empty = await post({op:'download', path:'empty'}, key)
      assert.equal(empty.status, 200)
      assert.equal((await empty.arrayBuffer()).byteLength, 0)
      for (const path of ['docs', '../outside', '/absolute', '', 'docs/../empty']) {
        assert.equal((await post({op:'download', path}, key)).status, 400)
      }
      if (process.platform !== 'win32') {
        await symlink(request.path, join(root, 'file-link'))
        for (const path of ['file-link', `linked/${name}`]) {
          assert.notEqual((await post({op:'download', path}, key)).status, 200)
        }
      }
    } finally { mode = 'danger-full-access' }
    await tool.execute({op:'delete', path:request.path}, {agent})
  })
  await t.test('stream limits and interrupted uploads leave no temporary files', async () => {
    const limit = 100 * 1024 * 1024
    assert.equal((await upload('big', 'x', 'docs', {'Content-Length':String(limit + 1)})).status, 413)
    assert.equal((await upload('short', 'x', 'docs', {'Content-Length':'20'})).status, 400)
    const chunk = new Uint8Array(1024 * 1024)
    let remaining = 101
    const large = new ReadableStream({pull(c) { if (remaining-- > 0) c.enqueue(chunk); else c.close() }})
    assert.equal((await upload('big', large)).status, 413)
    const abort = new AbortController()
    const interrupted = new ReadableStream({pull(c) { c.enqueue(chunk); setImmediate(() => abort.abort()) }}, {highWaterMark:0})
    assert.notEqual((await upload('partial', interrupted, 'docs', {}, abort.signal)).status, 200)
    assert.deepEqual(await readdir(join(root, 'docs')), [])
  })
  const move = {op: 'move', path: create.path, to: 'docs/文档.md'}
  assert.equal((await post(move, key)).status, 200)
  assert.equal((await tool.execute({op: 'search', path: '', query: '文档'}, {agent})).entries[0].path, move.to)
  mode = 'read-only'
  assert.equal((await post({op:'list', path:''}, key)).headers.get('X-Workspace-Read-Only'), '1')
  assert.equal((await post({op: 'delete', path: 'docs'}, key)).status, 403)
  mode = 'danger-full-access'
  cwd = join(root, 'docs')
  assert.equal((await upload('stale', 'x', '')).status, 409)
  assert.equal((await post({op: 'delete', path: create.path}, key)).status, 409)
  const {entries} = await (await post({op: 'list', path: ''})).json()
  assert.equal(entries[0].name, create.path)
})
