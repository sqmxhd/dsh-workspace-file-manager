import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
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
  const key = list.headers.get('X-Workspace-Key')
  assert.ok(key)
  const hidden = { op: 'create', path: '.private.md', text: '' }
  assert.equal((await post(hidden, key)).status, 200)
  const query = { op: 'search', path: '', query: 'private' }
  assert.deepEqual((await (await post(query, key)).json()).entries, [])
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
  const move = {op: 'move', path: create.path, to: 'docs/文档.md'}
  assert.equal((await post(move, key)).status, 200)
  assert.equal((await tool.execute({op: 'search', path: '', query: '文档'}, {agent})).entries[0].path, move.to)
  mode = 'read-only'
  assert.equal((await post({op:'list', path:''}, key)).headers.get('X-Workspace-Read-Only'), '1')
  assert.equal((await post({op: 'delete', path: 'docs'}, key)).status, 403)
  mode = 'danger-full-access'
  cwd = join(root, 'docs')
  assert.equal((await post({op: 'delete', path: create.path}, key)).status, 409)
  const {entries} = await (await post({op: 'list', path: ''})).json()
  assert.equal(entries[0].name, create.path)
})
