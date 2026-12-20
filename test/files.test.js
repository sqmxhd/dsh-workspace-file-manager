import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, mkdir, writeFile, readFile, rm, symlink} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {basename, dirname, join} from 'node:path'
import fsOps from '../fs-ops.cjs'

test('file manager preserves originals, handles binary copies, and confines edits to the workspace', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'dsh-file-ops-test-'))
  t.after(async () => {
    assert.equal(dirname(temp), tmpdir())
    assert.ok(basename(temp).startsWith('dsh-file-ops-test-'))
    await rm(temp, {recursive:true, force:true})
  })
  const root = join(temp, 'workspace')
  await mkdir(root)
  const run = (op, path, extra) => fsOps.operate(root, {op,path,...extra})
  await run('mkdir','source')
  await run('mkdir','.config')
  await run('create','.config/example.txt')
  await run('create','source/.example.env')
  await run('create','source/example.txt')
  assert.deepEqual((await run('list', '')).entries.map(e => e.name), ['source'])
  assert.deepEqual((await run('list', '', {showHidden:true})).entries.map(e => e.name), ['.config', 'source'])
  const matches = async showHidden => (await run('search', '', {query:'example', showHidden})).entries.map(e => e.path).sort()
  assert.deepEqual(await matches(false), ['source/example.txt'])
  assert.deepEqual(await matches(true), ['.config/example.txt','source/.example.env','source/example.txt'])
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO8CX1sAAAAASUVORK5CYII=', 'base64')
  await writeFile(join(root,'source','dot.png'), png)
  const image = await run('read','source/dot.png')
  assert.equal(image.kind, 'image')
  assert.ok(image.dataUrl.startsWith('data:image/png;base64,'))
  const a = await run('duplicate','source')
  const b = await run('duplicate','source')
  assert.notEqual(a.path, b.path)
  assert.deepEqual(await readFile(join(root,b.path,'dot.png')), png)
  await run('rename',a.path,{to:'renamed'})
  await run('copy','renamed/dot.png',{to:'copy.png'})
  await assert.rejects(run('copy','copy.png',{to:'source/dot.png'}))
  await assert.rejects(run('move','source',{to:'source/inside'}))
  await run('delete','renamed')
  await assert.rejects(run('read','renamed/dot.png'))
  await writeFile(join(temp,'outside.txt'), 'outside')
  await symlink(temp,join(root,'outside'), 'dir')
  await assert.rejects(run('read','../outside.txt'))
  await assert.rejects(run('delete','outside/outside.txt'))
  await assert.rejects(run('delete',''))
  assert.equal(await readFile(join(temp,'outside.txt'),'utf8'), 'outside')
})
