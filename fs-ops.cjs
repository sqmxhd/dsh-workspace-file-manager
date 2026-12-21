'use strict'
const fs = require('node:fs/promises')
const C = require('node:fs').constants
const path = require('node:path')
const {createHash, randomUUID} = require('node:crypto')
const {Readable} = require('node:stream')
const TEXT_LIMIT = 1024 * 1024
const IMAGE_LIMIT = 4 * TEXT_LIMIT
const UPLOAD_LIMIT = 100 * 1024 * 1024
const queues = new Map()
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
function fail(message) { throw new Error(message) }

function relative(value, allowRoot = false) {
  if (value === '' && allowRoot) return ''
  if (typeof value !== 'string' || value.length > 4096 || /[\\\x00-\x1f]/.test(value) || /^[a-z]:/i.test(value)) fail('需要工作区相对路径')
  for (const name of value.split('/')) {
    if (!name || name === '.' || name === '..') fail('路径包含无效组成部分')
    if (process.platform === 'win32' && (/[<>:"|?*]|[ .]$/.test(name) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))) fail('文件名无效')
  }
  return value
}

// Pin ancestors on Linux so replacing a directory with a symlink cannot redirect I/O.
async function withDir(target, fn) {
  if (process.platform !== 'linux') {
    if (!(await fs.lstat(target)).isDirectory()) fail('无法进入符号链接或非目录')
    return fn(target)
  }
  const dir = await fs.open(target, C.O_RDONLY | C.O_DIRECTORY | C.O_NOFOLLOW)
  try { return await fn(`/proc/self/fd/${dir.fd}`) } finally { await dir.close() }
}

function descend(dir, parts, fn, i = 0) {
  if (i === parts.length) return fn(dir)
  return withDir(path.join(dir, parts[i]), child => descend(child, parts, fn, i + 1))
}

function withParent(root, rel, fn) {
  const parts = rel.split('/')
  const name = parts.pop()
  return descend(root, parts, dir => fn(path.join(dir, name), dir))
}

async function browse(root, rel, query, showHidden) {
  const entries = []
  let visits = 0, truncated = false
  async function walk(dir, prefix, depth) {
    for await (const item of await fs.opendir(dir)) {
      if (!showHidden && item.name.startsWith('.')) continue
      if (++visits > 20000) { truncated = true; break }
      const child = path.join(dir, item.name)
      const childRel = prefix ? `${prefix}/${item.name}` : item.name
      const stat = await fs.lstat(child)
      if (!query || item.name.toLowerCase().includes(query)) {
        const type = stat.isDirectory() ? 'directory' : stat.isFile() ? 'file' : stat.isSymbolicLink() ? 'link' : 'other'
        entries.push({name:item.name, path:childRel, type, size:stat.size, mtimeMs:stat.mtimeMs})
        if (query && entries.length >= 300) { truncated = true; break }
      }
      if (query && stat.isDirectory()) {
        if (depth >= 128) { truncated = true; break }
        try { await withDir(child, sub => walk(sub, childRel, depth + 1)) }
        catch (err) { if (!['EACCES','ENOENT','ENOTDIR','ELOOP'].includes(err.code)) throw err }
        if (truncated) break
      }
    }
  }
  await descend(root, rel ? rel.split('/') : [], dir => walk(dir, rel, 0))
  entries.sort((a,b) => Number(b.type === 'directory') - Number(a.type === 'directory') || a.path.localeCompare(b.path, 'zh-CN', {numeric:true}))
  return {path:rel, entries, truncated}
}

async function openFile(target) {
  if (!(await fs.lstat(target)).isFile()) fail('仅支持普通文件')
  const file = await fs.open(target, C.O_RDONLY | (C.O_NOFOLLOW || 0) | (C.O_NONBLOCK || 0))
  try {
    const stat = await file.stat()
    if (!stat.isFile()) fail('仅支持普通文件')
    return {file, stat}
  } catch (error) {
    await file.close()
    throw error
  }
}

async function withFile(target, fn) {
  const {file, stat} = await openFile(target)
  try { return await fn(file, stat) } finally { await file.close() }
}

async function download(target, signal) {
  const {file, stat} = await openFile(target)
  try {
    signal?.throwIfAborted()
    if (stat.size === 0) {
      await file.close()
      return {body: null, size: 0}
    }
    // Stream the validated descriptor, without reopening by name or holding the workspace queue.
    const stream = file.createReadStream({autoClose: true, end: stat.size - 1, signal})
    return {body: Readable.toWeb(stream), size: stat.size}
  } catch (error) {
    await file.close()
    throw error
  }
}

async function readBytes(target) {
  return withFile(target, async (file, stat) => {
    if (stat.size > IMAGE_LIMIT) fail('预览文件超过 4 MiB')
    const bytes = Buffer.alloc(stat.size + 1)
    let used = 0
    while (used < bytes.length) {
      const {bytesRead} = await file.read(bytes, used, bytes.length - used, used)
      if (!bytesRead) break
      used += bytesRead
    }
    if (used !== stat.size) fail('文件正在变化，请重新打开')
    return bytes.subarray(0, used)
  })
}

function imageType(bytes) {
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (/^GIF8[79]a$/.test(bytes.toString('latin1', 0, 6))) return 'image/gif'
  if (bytes.toString('latin1',0,4) === 'RIFF' && bytes.toString('latin1',8,12) === 'WEBP') return 'image/webp'
}

function textValue(bytes) {
  if (bytes.length > TEXT_LIMIT) fail('文本超过 1 MiB')
  let text
  try { text = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes) }
  catch { fail('文件编码或格式不支持预览') }
  if (/[\x00-\x08\x0e-\x1a]/.test(text)) fail('无法预览此二进制文件')
  return text
}

function payload(req) {
  if ('dataUrl' in req) fail('仅支持写入文本')
  const text = req.op === 'create' && req.text === undefined ? '' : req.text
  if (typeof text !== 'string' || Buffer.byteLength(text) > TEXT_LIMIT) fail('需要 1 MiB 以内的 UTF-8 文本')
  return Buffer.from(text)
}

async function exists(target) {
  try { await fs.lstat(target); return true } catch (err) { if (err.code === 'ENOENT') return false; throw err }
}

async function save(target, dir, req) {
  const bytes = payload(req)
  const create = req.op === 'create'
  let mode = 0o666
  if (!create) {
    const stat = await fs.lstat(target)
    if (!stat.isFile()) fail('只能覆盖普通文件')
    mode = stat.mode & 0o777
  }
  const temp = path.join(dir, `.dsh-save-${randomUUID()}`)
  const file = await fs.open(temp, 'wx', mode)
  try {
    try { await file.writeFile(bytes) } finally { await file.close() }
    if (create) await fs.link(temp, target)
    else {
      const current = await readBytes(target)
      if (imageType(current)) fail('图片仅支持预览')
      textValue(current)
      if (req.version !== undefined && digest(current) !== req.version) fail('文件已变更，请重新打开后编辑')
      await fs.rename(temp, target)
    }
  } finally { await fs.unlink(temp).catch(err => { if (err.code !== 'ENOENT') throw err }) }
  return {path:req.path, version:digest(bytes)}
}

async function upload(root, {path:folder, name, body, length, signal, beforeCommit}) {
  relative(folder, true)
  if (typeof name !== 'string' || !name.trim() || name.includes('/') || /[\x7f\p{Cs}]/u.test(name)) fail('上传文件名无效')
  relative(name)
  const rel = relative(folder ? `${folder}/${name}` : name)
  const tooLarge = () => Object.assign(new Error('单个上传文件不能超过 100 MiB。'), {status:413})
  if (length !== null && !/^\d+$/.test(length)) fail('上传长度无效')
  if (Number(length) > UPLOAD_LIMIT) throw tooLarge()
  signal.throwIfAborted()
  return withParent(root, rel, async (target, dir) => {
    if (await exists(target)) throw Object.assign(new Error('目标已存在'), {code:'EEXIST'})
    const temp = path.join(dir, `.dsh-upload-${randomUUID()}`)
    const file = await fs.open(temp, 'wx', 0o600)
    let size = 0
    try {
      try {
        for await (const chunk of body ? Readable.fromWeb(body, {signal}) : []) {
          size += chunk.byteLength
          if (size > UPLOAD_LIMIT) throw tooLarge()
          await file.writeFile(chunk)
        }
      } finally { await file.close() }
      if (length !== null && size !== Number(length)) fail('上传文件不完整')
      await beforeCommit()
      // Publish only complete files. A concurrent creator wins without being overwritten.
      await fs.link(temp, target)
      return {path:rel, size}
    } finally { await fs.unlink(temp).catch(err => { if (err.code !== 'ENOENT') throw err }) }
  })
}

async function remove(target) {
  if (!(await fs.lstat(target)).isDirectory()) return fs.unlink(target)
  await withDir(target, async dir => {
    for await (const item of await fs.opendir(dir)) await remove(path.join(dir, item.name))
  })
  await fs.rmdir(target)
}

async function copy(source, dest) {
  const stat = await fs.lstat(source)
  if (stat.isFile()) {
    return withFile(source, async (file, info) => {
      const out = await fs.open(dest, 'wx', info.mode & 0o777)
      try {
        try {
          const buf = Buffer.allocUnsafe(64 * 1024)
          let position = 0
          while (position < info.size) {
            const {bytesRead} = await file.read(buf, 0, Math.min(buf.length, info.size - position), position)
            if (!bytesRead) fail('复制期间源文件发生变化')
            await out.writeFile(buf.subarray(0, bytesRead))
            position += bytesRead
          }
        } finally { await out.close() }
      } catch (err) { await fs.unlink(dest); throw err }
    })
  }
  if (!stat.isDirectory()) fail('不能复制符号链接或特殊文件')
  await fs.mkdir(dest)
  try {
    await withDir(source, src => withDir(dest, async dst => {
      for await (const item of await fs.opendir(src)) await copy(path.join(src,item.name),path.join(dst,item.name))
    }))
  } catch (err) { await remove(dest); throw err }
}

async function duplicate(target, dir, rel) {
  const name = path.posix.basename(rel)
  const ext = (await fs.lstat(target)).isDirectory() ? '' : path.posix.extname(name)
  const stem = name.slice(0, name.length - ext.length)
  for (let i = 1; i <= 10000; i++) {
    const newName = `${stem} - 副本${i > 1 ? ` (${i})` : ''}${ext}`
    const dest = path.join(dir, newName)
    if (await exists(dest)) continue
    await copy(target, dest)
    return {path:path.posix.join(path.posix.dirname(rel),newName)}
  }
  fail('请手动指定副本名称')
}

async function run(root, req) {
  const {op} = req
  if (op === 'upload') return upload(root, req)
  const browsing = op === 'list' || op === 'search'
  const rel = relative(req.path ?? (browsing ? '' : undefined), browsing)
  if (browsing) {
    let query = ''
    if (op === 'search') {
      if (typeof req.query !== 'string' || !req.query.trim() || req.query.length > 512) fail('请输入要搜索的文件名')
      query = req.query.trim().toLowerCase()
    }
    return browse(root, rel, query, req.showHidden === true)
  }
  return withParent(root, rel, async (target, dir) => {
    switch (op) {
      case 'download': return download(target, req.signal)
      case 'read': {
        const bytes = await readBytes(target)
        const mime = imageType(bytes)
        const body = mime ? {kind:'image', dataUrl:`data:${mime};base64,${bytes.toString('base64')}`} : {kind:'text', text:textValue(bytes)}
        return {path:rel, version:digest(bytes), ...body}
      }
      case 'mkdir': await fs.mkdir(target); break
      case 'delete': await remove(target); break
      case 'write': case 'create': return save(target, dir, req)
      case 'duplicate': return duplicate(target, dir, rel)
      case 'copy': case 'move': case 'rename': {
        const to = relative(req.to)
        if (to === rel || to.startsWith(rel + '/')) fail('目标不能是原路径或其子目录')
        return withParent(root, to, async dest => {
          if (await exists(dest)) fail('目标已存在，请换一个名称')
          if (op === 'copy') await copy(target, dest)
          else await fs.rename(target, dest)
          return {path:to}
        })
      }
      default: fail('不支持的操作')
    }
    return {path:rel}
  })
}

// The host supplies the trusted workspace. Serialize requests sharing that workspace.
async function operate(root, request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) fail('请求格式无效')
  if (typeof root !== 'string' || !path.isAbsolute(root)) fail('工作区不可用')
  const base = await fs.realpath(root)
  const previous = queues.get(base) || Promise.resolve()
  const task = previous.catch(() => {}).then(() => withDir(base, dir => run(dir, request)))
  queues.set(base, task)
  try { return await task }
  finally { if (queues.get(base) === task) queues.delete(base) }
}

module.exports = {operate}
