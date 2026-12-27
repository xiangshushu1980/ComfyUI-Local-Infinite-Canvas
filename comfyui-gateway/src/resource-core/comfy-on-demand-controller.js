import { randomUUID } from 'node:crypto'
import { createHash } from 'node:crypto'
import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { createComfyResourceProvider } from './comfy-resource-provider.js'
import { createCoreClient, claimResourceKey, ownsHeldClaim } from './resource-core-client.js'
import { createResourceAdapter } from './resource-adapter.js'

const routePrefix = '/api/comfy/on-demand/'
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function failure(status, code, message) {
  return Object.assign(new Error(message), { status, code })
}

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  response.end(JSON.stringify(body))
}

async function readBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 2 * 1024 * 1024) throw failure(413, 'BODY_TOO_LARGE', 'Request body exceeds 2 MiB')
    chunks.push(chunk)
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (body && typeof body === 'object' && !Array.isArray(body)) return body
  } catch {
    // Handled as a bad request below.
  }
  throw failure(400, 'BAD_REQUEST', 'A JSON object is required')
}

async function readRecord(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return null
  }
}

async function saveRecord(directory, path, record) {
  const temp = join(directory, '.finish-' + randomUUID())
  try {
    const file = await open(temp, 'wx', 0o600)
    try {
      await file.writeFile(JSON.stringify(record))
      await file.sync()
    } finally {
      await file.close()
    }
    await rename(temp, path)
    const parent = await open(directory, 'r')
    try {
      await parent.sync()
    } finally {
      await parent.close()
    }
  } finally {
    await unlink(temp).catch(error => { if (error.code !== 'ENOENT') throw error })
  }
}

// Mount in the one long-lived controller that guards the backend's ingress.
export async function createComfyOnDemandController({
  coreBase, adapterToken, stateDir, host, resource, comfyBase, checkExclusiveIngress, probeDevice, workerLifecycle, ingressToken, sharedProvider,
}) {
  const resourceKey = claimResourceKey(host, resource)
  if (!adapterToken || !stateDir) throw new Error('ComfyUI controller requires an Adapter token and a private state directory')
  const journalDir = join(stateDir, 'submissions')
  const finishDir = join(stateDir, 'finishes')
  await Promise.all([journalDir, finishDir].map(dir => mkdir(dir, { recursive: true, mode: 0o700 })))
  const coreOptions = { base: coreBase, timeoutMs: 5000 }
  const adapterCore = createCoreClient({ ...coreOptions, token: adapterToken })
  const provider = sharedProvider ?? createComfyResourceProvider(adapterCore, {
    host, resource, comfyBase, journalDir, checkExclusiveIngress, probeDevice, workerLifecycle, ingressToken,
  })
  const adapter = createResourceAdapter(adapterCore, { host, resource, sample: provider.sample })
  const finishing = new Map()

  async function finish(body, principal, ownerToken) {
    const { transitionId, claimId, generation } = body
    if (typeof transitionId !== 'string' || !uuid.test(transitionId)) throw failure(400, 'BAD_TRANSITION', 'A transition ID is required')
    const ongoing = finishing.get(transitionId)
    if (ongoing) {
      if (ongoing.principal !== principal || ongoing.claimId !== claimId || ongoing.generation !== generation) {
        throw failure(403, 'COMFY_RELEASE_MISMATCH', 'This release belongs to another Claim')
      }
      return { status: 'RELEASE_PENDING' }
    }
    finishing.set(transitionId, { principal, claimId, generation })
    const path = join(finishDir, transitionId + '.json')
    let mayRecordFailure = false
    try {
      let saved = await readRecord(path)
      if (!saved) {
        const { claim, transition } = await adapterCore.inspect(host, resource)
        const isRelease = transition?.kind === 'release' && claim?.owner === principal
        const isTakeover = transition?.kind === 'takeover' && transition.target?.owner === principal
        if ((!isRelease && !isTakeover) || claim.id !== claimId || claim.generation !== generation ||
            claim.workload !== 'comfyui' || transition?.id !== transitionId) {
          throw failure(409, 'COMFY_TRANSITION_MISMATCH', 'No matching ComfyUI release or takeover')
        }
        if (isTakeover && transition.target.sessionBinding) {
          const binding = typeof body.sessionSecret === 'string'
            ? createHash('sha256').update(body.sessionSecret).digest('hex') : ''
          if (!binding || binding !== transition.target.sessionBinding) {
            throw failure(403, 'COMFY_TRANSITION_MISMATCH', 'Takeover belongs to another Agent Session')
          }
        }
        mayRecordFailure = true
        const command = await adapter.prepare('finish', { transitionId })
        saved = { principal, claimId, generation, command,
          ...(isTakeover && transition.target.sessionBinding ? { sessionBinding: transition.target.sessionBinding } : {}) }
        await saveRecord(finishDir, path, saved)
      }
      if (saved.principal !== principal || saved.claimId !== claimId || saved.generation !== generation) {
        throw failure(403, 'COMFY_RELEASE_MISMATCH', 'This release belongs to another Claim')
      }
      if (saved.sessionBinding) {
        const binding = typeof body.sessionSecret === 'string'
          ? createHash('sha256').update(body.sessionSecret).digest('hex') : ''
        if (binding !== saved.sessionBinding) throw failure(403, 'COMFY_TRANSITION_MISMATCH', 'Takeover belongs to another Agent Session')
      }
      if (saved.result) {
        if (saved.result.status === 'TAKEN_OVER') {
          const current = (await adapterCore.inspect(host, resource)).claim
          if (current?.state !== 'held' || current.id !== saved.result.claim?.id || current.owner !== principal ||
              current.generation !== saved.result.claim.generation || current.workload !== 'comfyui') {
            throw failure(409, 'COMFY_TAKEOVER_STALE', 'The completed takeover Claim is no longer current')
          }
        }
        return saved.result
      }
      mayRecordFailure = true
      try {
        if (!workerLifecycle && await checkExclusiveIngress({ resourceKey }) !== true) {
          throw failure(503, 'COMFY_INGRESS_UNCONFIRMED', 'Exclusive ComfyUI ingress is unconfirmed')
        }
        const receipt = await adapter.submit(saved.command)
        if (receipt.transition?.id !== transitionId || receipt.transition.state !== 'completed') {
          throw failure(502, 'COMFY_TRANSITION_UNCONFIRMED', 'Transition completion is unconfirmed')
        }
        if (receipt.transition.kind === 'takeover') {
          if (receipt.claim?.owner !== principal || receipt.claim.state !== 'held' ||
              receipt.claim.generation <= generation || receipt.claim.workload !== 'comfyui' || !workerLifecycle) {
            throw failure(502, 'COMFY_TAKEOVER_UNCONFIRMED', 'New Claim ownership is unconfirmed')
          }
          const current = (await adapterCore.inspect(host, resource)).claim
          if (current?.state !== 'held' || current.id !== receipt.claim.id || current.owner !== principal || current.workload !== 'comfyui' ||
              current.generation !== receipt.claim.generation) {
            throw failure(409, 'COMFY_TAKEOVER_STALE', 'The granted ComfyUI Claim is no longer current')
          }
          const ownerCore = createCoreClient({ ...coreOptions, token: ownerToken })
          if (!saved.startup) {
            saved.startup = { workId: randomUUID(), beginOperationId: randomUUID(), endOperationId: randomUUID() }
            await saveRecord(finishDir, path, saved)
          }
          const startup = saved.startup
          let afterStart = (await adapterCore.inspect(host, resource)).claim
          if (!saved.oldWorkerComplete) {
            await workerLifecycle.complete({ claimId, generation })
            saved.oldWorkerComplete = true
            await saveRecord(finishDir, path, saved)
          }
          if (!Object.hasOwn(afterStart.activeWorks || {}, startup.workId)) {
            if (saved.startup.workerStarted) {
              await workerLifecycle.begin(afterStart)
            } else {
              await ownerCore.mutate('claims/begin-work', {
                host, resource, claimId: current.id, generation: current.generation,
                expectedRevision: afterStart.revision, sessionSecret: body.sessionSecret, workId: startup.workId,
              }, startup.beginOperationId)
              afterStart = (await adapterCore.inspect(host, resource)).claim
              if (!Object.hasOwn(afterStart.activeWorks || {}, startup.workId)) {
                throw failure(409, 'COMFY_TAKEOVER_STALE', 'Startup Work fence was not confirmed')
              }
              await workerLifecycle.begin(afterStart)
              saved.startup.workerStarted = true
              await saveRecord(finishDir, path, saved)
            }
          } else {
            await workerLifecycle.begin(afterStart)
            if (!saved.startup.workerStarted) {
              saved.startup.workerStarted = true
              await saveRecord(finishDir, path, saved)
            }
          }
          afterStart = (await adapterCore.inspect(host, resource)).claim
          if (afterStart?.state !== 'held' || afterStart.id !== current.id || afterStart.owner !== principal || afterStart.workload !== 'comfyui' ||
              afterStart.generation !== current.generation) {
            throw failure(409, 'COMFY_TAKEOVER_STALE', 'Claim changed while the new Worker was starting')
          }
          if (Object.hasOwn(afterStart.activeWorks || {}, startup.workId)) {
            await adapterCore.mutate('claims/end-work', {
              host, resource, claimId: current.id, generation: current.generation,
              expectedRevision: afterStart.revision, workId: startup.workId,
            }, startup.endOperationId)
          }
          const finalClaim = (await adapterCore.inspect(host, resource)).claim
          if (finalClaim?.state !== 'held' || finalClaim.id !== current.id || finalClaim.owner !== principal ||
              finalClaim.generation !== current.generation || Object.hasOwn(finalClaim.activeWorks || {}, startup.workId)) {
            throw failure(409, 'COMFY_TAKEOVER_STALE', 'New Worker startup result is not current')
          }
          saved.result = { status: 'TAKEN_OVER', claim: finalClaim, transitionId }
          await saveRecord(finishDir, path, saved)
          return saved.result
        }
        if (receipt.claim !== null) throw failure(502, 'COMFY_RELEASE_UNCONFIRMED', 'Release completion is unconfirmed')
      } catch (error) {
        if (error.code !== 'EVIDENCE_STALE') throw error
        // A committed command replays before the Core checks freshness. A stale proof can be replaced.
        await unlink(path)
        return { status: 'RELEASE_PENDING' }
      }
      await workerLifecycle?.complete({ claimId, generation })
      saved.result = { status: 'RELEASED', claimId, transitionId }
      await saveRecord(finishDir, path, saved)
      return saved.result
    } catch (error) {
      if (error.code === 'COMFY_DRAIN_PENDING') return { status: 'RELEASE_PENDING' }
      if (mayRecordFailure) {
        try {
          const current = await adapterCore.inspect(host, resource)
          if (current.claim?.state === 'draining' && current.transition?.id === transitionId) {
            await adapterCore.mutate('transitions/fail', {
              host, resource, transitionId,
              failureReason: String(error.message || error).slice(0, 1024),
            })
          }
        } catch (recordError) {
          error.failureRecordError = recordError.message
        }
      }
      throw error
    } finally {
      finishing.delete(transitionId)
    }
  }

  return async (request, response) => {
    try {
      if (!loopback.has(request.socket.remoteAddress)) throw failure(403, 'LOCAL_ONLY', 'The controller accepts loopback clients')
      const action = request.url?.startsWith(routePrefix) ? request.url.slice(routePrefix.length) : null
      if (request.method !== 'POST' || !['ready', 'submit', 'finish', 'takeover', 'end-work'].includes(action)) {
        throw failure(404, 'NOT_FOUND', 'Unknown ComfyUI controller route')
      }
      const auth = /^Bearer (\S+)$/.exec(request.headers.authorization || '')
      if (!auth) throw failure(401, 'CORE_UNAUTHENTICATED', 'A Core owner bearer credential is required')
      const principal = await createCoreClient({ ...coreOptions, token: auth[1] }).identity()
      if (/^(reader|admin|adapter):/.test(principal)) throw failure(403, 'CORE_FORBIDDEN', 'A Core owner credential is required')
      const body = await readBody(request)
      if (body.resourceKey !== resourceKey) throw failure(409, 'RESOURCE_MISMATCH', 'Resource does not match this controller')

      if (action === 'ready') {
        const admission = await adapter.prepareAdmission()
        if (admission.claim) {
          throw failure(409, 'COMFY_RESOURCE_CLAIMED', 'ComfyUI resource is not idle')
        }
        await adapter.submit(admission.command)
        return send(response, 200, { status: 'READY_FOR_REQUEST', resourceKey })
      }
      if (typeof body.claimId !== 'string' || !uuid.test(body.claimId) || !Number.isSafeInteger(body.generation) || body.generation < 1) {
        throw failure(400, 'BAD_CLAIM', 'A Claim ID and generation are required')
      }
      if (action === 'submit') {
        if (!body.prompt || typeof body.prompt !== 'object' || Array.isArray(body.prompt)) {
          throw failure(400, 'BAD_PROMPT', 'A ComfyUI workflow is required')
        }
        const result = await provider.submit(
          { claimId: body.claimId, generation: body.generation, principal, sessionSecret: body.sessionSecret },
          { prompt: body.prompt }, { workId: body.workId, workOperationId: body.workOperationId },
        )
        return send(response, 202, { status: 'SUBMITTED', promptId: result.prompt_id })
      }
      if (action === 'end-work') {
        const ownerCore = createCoreClient({ ...coreOptions, token: auth[1] })
        const claim = (await ownerCore.inspect(host, resource)).claim
        const sameClaim = claim?.id === body.claimId && claim.generation === body.generation &&
          claim.owner === principal && claim.workload === 'comfyui'
        if (!sameClaim) {
          throw failure(409, 'COMFY_WORK_NOT_ACTIVE', 'This session work is no longer current')
        }
        if (Object.hasOwn(claim.activeWorks || {}, body.workId) &&
            !ownsHeldClaim(claim, { id: body.claimId, principal, sessionSecret: body.sessionSecret, workload: 'comfyui' })) {
          throw failure(409, 'COMFY_WORK_NOT_ACTIVE', 'This session does not own the active work')
        }
        const active = Object.hasOwn(claim.activeWorks || {}, body.workId) ? claim.activeWorks[body.workId] : undefined
        if (active && !await provider.workTerminal(body.workId, active.operationId)) {
          return send(response, 202, { terminal: false, workState: 'busy' })
        }
        const result = await adapterCore.mutate('claims/end-work', {
          host, resource, claimId: body.claimId, generation: body.generation,
          expectedRevision: body.expectedRevision, workId: body.workId,
        }, body.operationId)
        if (active) await provider.clearWork(body.workId, active.operationId)
        return send(response, 200, { terminal: true, ...result })
      }
      const result = await finish(body, principal, auth[1])
      return send(response, ['RELEASED', 'TAKEN_OVER'].includes(result.status) ? 200 : 202, result)
    } catch (error) {
      const status = ['COMFY_SUBMISSION_EXISTS', 'COMFY_CLAIM_MISMATCH', 'COMFY_ADMISSION_CLOSED', 'COMFY_DRAIN_PENDING', 'COMFY_WORK_NOT_ACTIVE'].includes(error.code)
        ? 409 : error.status || 503
      return send(response, status, { code: error.code || 'COMFY_CONTROLLER_UNAVAILABLE',
        message: error.message, ...(error.promptId ? { promptId: error.promptId } : {}) })
    }
  }
}
