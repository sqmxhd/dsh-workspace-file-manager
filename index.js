import { createHash } from 'node:crypto'
import { basename, sep } from 'node:path'
import fsOps from './fs-ops.cjs'

export const inject = ['connection', 'workingDirectory', 'sessionController', 'sandboxPolicy', 'tools']
const reads = new Set(['list', 'read', 'search'])
const operations = [...reads, 'create', 'mkdir', 'write', 'rename', 'copy', 'move', 'duplicate', 'delete']
const failure = (message, status) => Object.assign(new Error(message), { status })
const reply = (body, status, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } })

async function readPayload(request) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (type === 'application/octet-stream') {
    try {
      const { sessionId, path, name } = JSON.parse(decodeURIComponent(request.headers.get('X-Upload-Meta')))
      return { sessionId, request: { op: 'upload', path, name } }
    } catch { throw failure('上传信息无效。', 400) }
  }
  if (type !== 'application/json') throw failure('需要 JSON 或二进制文件请求。', 415)
  const chunks = []
  let length = 0
  for await (const chunk of request.body ?? []) {
    length += chunk.length
    if (length > 7 * 1024 * 1024) throw failure('请求超过大小限制。', 413)
    chunks.push(chunk)
  }
  const { sessionId, request: input } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (input?.op === 'upload') throw failure('上传需要二进制文件请求。', 415)
  return { sessionId, request: input }
}

export function apply(ctx) {
  async function checkAccess(agent, input, signal, http) {
    const root = await ctx.workingDirectory.ensure(agent, signal)
    const key = createHash('sha256').update(JSON.stringify([agent.id, root])).digest('hex')
    const expectedKey = http?.headers.get('X-Workspace-Key')
    const download = http && input.op === 'download'
    if (http && (expectedKey || !reads.has(input.op)) && expectedKey !== key) throw failure('工作目录已切换。请重新打开文件管理器。', 409)
    const { mode } = ctx.sandboxPolicy.resolve({ session: agent.session })
    if (!download && !reads.has(input.op) && mode === 'read-only') throw failure('当前会话为只读模式。', 403)
    if (!http && mode !== 'danger-full-access') throw failure('请在当前权限模式下使用 DSH 自带的文件工具。', 403)
    signal?.throwIfAborted()
    return { root, key, readOnly: mode === 'read-only' }
  }

  async function run(agent, input, { signal, http } = {}) {
    const upload = http && input?.op === 'upload'
    if (!agent || !input || (!upload && !operations.includes(input.op))) throw failure('无效的会话或文件操作。', 400)
    const { root, key, readOnly } = await checkAccess(agent, input, signal, http)
    if (input.op === 'write' && typeof input.version !== 'string') throw failure('请先重新打开文件，再保存修改。', 400)
    const value = await fsOps.operate(root, upload ? {
      ...input, body: http.body, length: http.headers.get('content-length'), signal,
      beforeCommit: () => checkAccess(agent, input, signal, http)
    } : input)
    if (http && (input.op === 'list' || input.op === 'search')) Object.assign(value, { root, separator: sep })
    return { value, key, readOnly }
  }

  // DSH authenticates exact connection.fetch routes and admits only the owner.
  ctx.connection.fetch.register({ path: '/api/workspace-file-manager', methods: ['POST'], requestBody: 'streaming', async fetch(request) {
    try {
      const { sessionId, request: input } = await readPayload(request)
      if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 200 || /[\\/\x00-\x1f]/.test(sessionId)) throw failure('无效的会话。', 400)
      const result = await ctx.sessionController.resolveAgent(sessionId)
      if (!result.agent) throw failure(result.error?.message || '会话不可用。', 404)
      if (input?.op === 'download') {
        const { root, key, readOnly } = await checkAccess(result.agent, input, request.signal, request)
        if (typeof input.path !== 'string') throw failure('需要文件路径。', 400)
        const name = encodeURIComponent(basename(input.path)).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))
        const { body, size } = await fsOps.operate(root, { op: 'download', path: input.path, signal: request.signal })
        return new Response(body, { headers: {
          'Content-Type': 'application/octet-stream', 'Content-Length': String(size),
          'Content-Disposition': `attachment; filename*=UTF-8''${name}`,
          'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
          'X-Workspace-Key': key, 'X-Workspace-Read-Only': readOnly ? '1' : '0'
        } })
      }
      const { value, key, readOnly } = await run(result.agent, input, { signal: request.signal, http: request })
      return reply(value, 200, { 'X-Workspace-Key': key, 'X-Workspace-Read-Only': readOnly ? '1' : '0' })
    } catch (error) {
      const messages = { EEXIST: '目标已存在，请换一个名称。', ENOENT: '文件或文件夹已不存在，请刷新列表。', EACCES: '没有访问此文件或文件夹的权限。', EPERM: '没有执行此操作的权限。', ENOSPC: '磁盘空间不足。', EXDEV: '无法跨文件系统移动，请复制后再删除原项。' }
      if (error.code === 'EEXIST') return reply({ code: 'EEXIST', error: messages.EEXIST }, 409)
      return reply({ error: messages[error.code] || error.message || '操作失败。' }, error.status || 400)
    }
  } })
  ctx.tools.register({
    name: 'workspace_file_manager', deferLoading: true,
    description: 'Manage files relative to the current workspace. Delete permanently removes the item including its contents. Available in full-access sessions.',
    parameters: { type: 'object', required: ['op', 'path'], additionalProperties: false, properties: {
      op: { type: 'string', enum: operations }, path: { type: 'string', description: 'Workspace-relative path. Empty for root.' },
      to: { type: 'string', description: 'Full relative destination for copy, move, or rename.' }, query: { type: 'string' },
      showHidden: { type: 'boolean', description: 'Include dotfiles and hidden directories when listing or searching. Defaults to false.' },
      text: { type: 'string' }, version: { type: 'string', description: 'Version from read, required for write.' }
    } },
    output: { schema: { type: 'object', additionalProperties: true }, render(_input, value) {
      if (value.kind === 'image') return [{ type: 'text', text: `Image: ${value.path}. Open in the file manager or use read_image.` }]
      const text = JSON.stringify(value)
      return [{ type: 'text', text: text.length > 18000 ? text.slice(0, 18000) + '\n[output truncated]' : text }]
    } },
    async execute(input, exec) { return (await run(exec.agent, input, { signal: exec.signal })).value }
  }, { when: ({ agent }) => ctx.sandboxPolicy.resolve({ session: agent.session }).mode === 'danger-full-access' })
}
