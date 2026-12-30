import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { randomUUID, createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
// Only verified completion closes a submission. Lost ACKs stay visible to stop.
export function gatewayRuntime(service, client, { onDemand, requestTimeoutMs, pollIntervalMs } = {}) {
  const active = new Set()
  const cancelled = new Map()
  const cancelPrompt = (id) => {
    if (!active.has(id)) throw new Error('unbound prompt')
    if (!cancelled.has(id)) cancelled.set(id, client.cancel(id))
    return cancelled.get(id)
  }
  async function run({ signal }, operation) {
    signal?.throwIfAborted()
    if (onDemand) service.call('start', 'comfyui')
    const finish = service.accept('comfyui')
    const prompts = []
    let uncertain = 0
    const comfy = {
      ...client,
      cancel: cancelPrompt,
      async submit(...args) {
        uncertain++
        let ack
        try {
          ack = await client.submit(...args)
        } catch (error) {
          if ([400, 403, 409].includes(error.httpStatus)) uncertain--
          throw error
        }
        prompts.push(ack.promptId)
        active.add(ack.promptId)
        uncertain--
        return ack
      },
    }
    try {
      return await operation({ comfy })
    } finally {
      if (!uncertain) {
        for (const id of prompts) {
          const cancellation = await cancelled.get(id)
          if (cancellation?.status !== 'deleted') {
            const deadline = onDemand && cancellation ? Date.now() + requestTimeoutMs : Date.now()
            for (;;) {
              const history = await client.history(id)
              if (history?.prompt?.[1] === id && (
                history.status?.completed === true && history.status.status_str === 'success' ||
                history.status?.completed === false && history.status.status_str === 'error'
              )) break
              if (Date.now() >= deadline) throw Error('unconfirmed prompt ' + id)
              await delay(pollIntervalMs)
            }
          }
          active.delete(id)
          cancelled.delete(id)
        }
        finish()
      }
    }
  }
  return {
    run,
    readCatalog: async () => ({ nodes: await client.objectInfo(), folderPaths: await client.folderPaths() }),
    cancelPrompt,
  }
}

// The raw endpoint shares the Gateway listener. Its capability is private to
// this fixture and isn't sent through browser-facing routes.
export async function openGateway(options, service, createApp) {
  createApp ??= (await import('./server.js')).createGatewayApp
  const { createComfyClient } = await import('./comfy-client.js')
  const origin = new URL(options.comfyUrl)
  if (
    origin.origin !== options.comfyUrl ||
    origin.hostname !== '127.0.0.1' ||
    origin.protocol !== 'http:' ||
    !(options.ingress || options.bearer)
  )
    throw Error('Expected guarded loopback worker')
  const client = createComfyClient({
    baseUrl: options.comfyUrl,
    ingress: options.ingress,
    bearer: options.bearer,
    strictBase: true,
    timeoutMs: options.requestTimeoutMs ?? 3000,
    retryAttempts: 1,
  })
  const runtime = gatewayRuntime(service, client, options)
  const { app, setup, tasks, comfy, logger, abortActiveRequests } = await createApp({
    ...options,
    strictBase: true,
    resourceClaims: runtime,
    acceptTask: () => {
      if (options.onDemand) service.call('start', 'comfyui')
      return service.accept('comfyui')
    },
    updateManifestUrl: '',
    updateManifestUrlBackup: '',
    resourcesIndexUrl: '',
    resourcesIndexUrlBackup: '',
  })
  const capability = options.capability ?? randomUUID()
  const server = createServer(async (req, res) => {
    if (req.url === '/internal/catalog' && req.method === 'GET') {
      if (req.headers.authorization !== 'Bearer ' + capability) return res.writeHead(403).end()
      try {
        const info = await client.objectInfo()
        return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(info))
      } catch {
        return res.writeHead(503).end()
      }
    }
    if (req.url !== '/internal/graph') return app(req, res)
    if (req.headers.authorization !== 'Bearer ' + capability || req.method !== 'POST')
      return res.writeHead(403).end()
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 8 * 1024 * 1024) return res.writeHead(413).end()
        chunks.push(chunk)
      }
      const { runId, plan } = JSON.parse(Buffer.concat(chunks))
      if (!/^[a-f0-9-]{36}$/.test(runId) || !plan?.graph?.[plan.output?.nodeId])
        return res.writeHead(400).end()
      const { graph, output } = plan
      const path = join(options.dataDir, runId)
      const hash = (data) => createHash('sha256').update(data).digest('hex')
      const save = (suffix, obj) =>
        writeFile(path + suffix, JSON.stringify(obj), { flag: 'wx', mode: 0o600 })
      const signal = AbortSignal.timeout(options.requestTimeoutMs ?? 5000)
      const data = await runtime.run({ signal }, async ({ comfy }) => {
        await save('.dispatch', { runId, graph: hash(JSON.stringify(graph)) })
        for (const upload of plan.uploads ?? []) {
          const bytes = Buffer.from(upload.data, 'base64')
          if (hash(bytes) !== upload.sha256 || !/^[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(upload.filename))
            throw Error('invalid upload')
          const file = await comfy.uploadImage(bytes, upload.filename, upload.mime)
          if (file.name !== upload.filename || file.subfolder || file.type !== 'input')
            throw Error('renamed upload')
        }
        const { promptId } = await comfy.submit(graph, { signal, clientId: runId })
        await save('.prompt', { promptId })
        for (;;) {
          const history = await comfy.history(promptId, { signal })
          if (history) {
            if (
              history.prompt?.[1] !== promptId ||
              history.status?.completed !== true ||
              history.prompt[3]?.client_id !== runId ||
              !isDeepStrictEqual(history.prompt[2], graph)
            )
              throw new Error('invalid history')
            const files = history.outputs[output.nodeId]?.[output.field]
            if (files?.length !== 1 || files[0].type !== 'output') throw new Error('output missing')
            const { buffer, contentType } = await comfy.view(files[0], { signal })
            await save('.receipt', {
              runId,
              promptId,
              history: hash(JSON.stringify(history)),
              output: hash(buffer),
            })
            return { history, contentType, data: buffer.toString('base64') }
          }
          await delay(options.pollIntervalMs ?? 10, undefined, { signal })
        }
      })
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(data))
    } catch (error) {
      res.writeHead(error.code === 'EEXIST' ? 409 : (error.status ?? 503)).end(error.message)
    }
  })
  await setup.scan(options.onDemand ? 'cached-start' : undefined)
  server.listen(options.port ?? 0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  if (!options.capability) await writeFile(join(options.dataDir, 'agent.json'), JSON.stringify({ url, capability }), {
    flag: 'wx',
    mode: 0o600,
  })
  async function gateway({ runId, plan }, signal) {
    const response = await fetch(url + '/internal/graph', {
      method: 'POST',
      signal,
      redirect: 'error',
      headers: { authorization: 'Bearer ' + capability },
      body: JSON.stringify({ runId, plan }),
    })
    if (!response.ok) throw new Error(await response.text())
    const { history, contentType, data } = await response.json()
    return { history, contentType, buffer: Buffer.from(data, 'base64') }
  }
  return {
    url,
    gateway,
    tasks,
    server,
    app, setup, comfy, resourceClaims: runtime, abortActiveRequests, logger,
    close: async () => {
      setup.stop?.()
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}

// The normal server.js entry point selects this mode via explicit configuration.
export async function runConfiguredGateway({ createGatewayApp, stopGateway, loadConfig }) {
  const config = loadConfig()
  const clientModule = process.env.GPU_SERVICE_CLIENT
  const graphKey = process.env.GPU_SERVICE_GRAPH_KEY_FILE
  const workerKey = process.env.GPU_SERVICE_COMFY_KEY_FILE
  if (config.host !== '127.0.0.1' || ![clientModule, graphKey, workerKey].every(p => p && isAbsolute(p)))
    throw Error('GPU service mode requires loopback and absolute client and key paths')
  const selected = JSON.parse(await readFile(process.env.GPU_SERVICE_CONFIG, 'utf8')).Services.comfyui
  if (selected.Origin !== config.comfyUrl || selected.KeyFile !== workerKey || !selected.Protected)
    throw Error('Gateway Worker does not match GPU service configuration')
  const { localServices } = await import(pathToFileURL(clientModule).href)
  const [capability, bearer] = await Promise.all([graphKey, workerKey].map(async p => (await readFile(p, 'utf8')).trim()))
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(capability) || !/^[A-Za-z0-9_-]{32,128}$/.test(bearer) || capability === bearer)
    throw Error('Distinct graph and worker credentials required')
  const gateway = await openGateway({ ...config, capability, bearer, onDemand: true }, localServices(), createGatewayApp)
  if (config.scanOnStart) gateway.setup.start()
  const cleanup = () => gateway.tasks.cleanup({ retentionDays: config.taskRetentionDays, maxTasks: config.maxStoredTasks })
    .catch(error => gateway.logger.warn(error.message))
  const timer = config.taskRetentionDays || config.maxStoredTasks ? setInterval(cleanup, config.cleanupIntervalMs) : null
  if (timer) void cleanup()
  let stopping = false
  const stop = async () => {
    if (stopping) return
    stopping = true
    clearInterval(timer)
    await stopGateway(gateway)
    process.exit(0)
  }
  gateway.app.locals.requestShutdown = () => void stop()
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  gateway.logger.info('GPU service Gateway listening on ' + gateway.url)
}
