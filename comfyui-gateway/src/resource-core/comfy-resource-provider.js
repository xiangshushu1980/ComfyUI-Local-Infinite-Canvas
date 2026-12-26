import { randomUUID } from 'node:crypto'
import { closeSync, fsyncSync, openSync, writeFileSync } from 'node:fs'
import { readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { claimResourceKey, ownsHeldClaim, requestJson } from './resource-core-client.js'

const promptName = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const evidenceMaxAgeMs = 5000

function drainPending(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'COMFY_DRAIN_PENDING' })
}

function recordSubmission(directory, promptId) {
  // Persist the ID before dispatch, including creation of the directory entry.
  const parent = openSync(directory, 'r')
  try {
    writeFileSync(join(directory, promptId), '', { flag: 'wx', mode: 0o600, flush: true })
    fsyncSync(parent)
  } finally {
    closeSync(parent)
  }
}

function terminalHistory(history, promptId) {
  const status = history[promptId]?.status
  if (status?.status_str === 'success' && status.completed === true) return true
  return status?.status_str === 'error' && Array.isArray(status.messages) &&
    status.messages.some(event => Array.isArray(event) &&
      ['execution_error', 'execution_interrupted'].includes(event[0]) && event[1]?.prompt_id === promptId)
}

export function createComfyResourceProvider(core, {
  host, resource, comfyBase, journalDir, checkExclusiveIngress, probeDevice, probeFault, workerLifecycle, ingressToken, request = requestJson,
}) {
  const resourceKey = claimResourceKey(host, resource)
  const origin = new URL(comfyBase)
  if (!['http:', 'https:'].includes(origin.protocol) ||
      !['127.0.0.1', '[::1]', 'localhost'].includes(origin.hostname) ||
      origin.href !== origin.origin + '/') {
    throw new Error('ComfyUI provider requires a loopback origin')
  }
  if (!journalDir || (!workerLifecycle && (typeof checkExclusiveIngress !== 'function' || typeof probeDevice !== 'function'))) {
    throw new Error('ComfyUI provider requires a submission journal and ingress/device probes')
  }

  let fencedThrough = 0
  let submitting = 0
  let sampling = false

  async function requireExclusiveIngress() {
    const check = workerLifecycle?.checkIngress ?? checkExclusiveIngress
    if (await check({ resourceKey }) !== true) {
      throw new Error('Exclusive ingress for this ComfyUI worker is unconfirmed')
    }
  }

  function requireAdmission(generation) {
    if (sampling || !Number.isSafeInteger(generation) || generation <= fencedThrough) {
      throw Object.assign(new Error('ComfyUI admission is closed for this Claim generation'), { code: 'COMFY_ADMISSION_CLOSED' })
    }
  }

  async function submit({ claimId, generation, principal, sessionSecret }, input, { signal, oneShot = false } = {}) {
    requireAdmission(generation)
    if (!claimId || !principal || !input?.prompt || typeof input.prompt !== 'object' || Array.isArray(input.prompt)) {
      throw new Error('Submit requires an authenticated Claim binding and a ComfyUI workflow')
    }
    // One-shot callers can recover the exact prompt ID even if the controller reply is lost.
    if (oneShot && !promptName.test(claimId)) throw new Error('One-shot submission requires a canonical Claim ID')
    submitting++
    const promptId = oneShot ? claimId : randomUUID()
    const entry = join(journalDir, promptId)
    let recorded = false
    let dispatched = false
    try {
      const checkClaim = async () => {
        const { claim } = await core.inspect(host, resource)
        if (!ownsHeldClaim(claim, { id: claimId, principal, sessionSecret, workload: 'comfyui' }) || claim.generation !== generation) {
          throw Object.assign(new Error('The current ComfyUI Claim does not match the submission'), { code: 'COMFY_CLAIM_MISMATCH' })
        }
        requireAdmission(generation)
        return claim
      }
      const initial = await checkClaim()
      if (workerLifecycle) await workerLifecycle.begin(initial)
      await requireExclusiveIngress()
      recordSubmission(journalDir, promptId)
      recorded = true
      await checkClaim()
      requireAdmission(generation)
      signal?.throwIfAborted()
      dispatched = true
      const response = await request(origin, '/prompt', {
        method: 'POST', body: { ...input, prompt_id: promptId }, signal, token: ingressToken,
      })
      if (response.prompt_id !== promptId) throw new Error('ComfyUI did not confirm the assigned prompt ID')
      return response
    } catch (error) {
      if (!dispatched && error.code === 'EEXIST') {
        throw Object.assign(new Error('This Claim already has a submitted or unresolved prompt'), {
          code: 'COMFY_SUBMISSION_EXISTS', promptId,
        })
      }
      // Only a response from ComfyUI's pre-enqueue validation can discard a dispatched ID.
      const rejected = error.status === 400 && error.body?.node_errors &&
        typeof error.body.error?.type === 'string'
      if (recorded && (!dispatched || rejected)) await unlink(entry)
      if (dispatched && !rejected) {
        throw Object.assign(new Error('ComfyUI submission is unresolved; check this prompt before retrying', { cause: error }), {
          code: 'COMFY_SUBMISSION_UNCERTAIN', promptId,
        })
      }
      throw error
    } finally {
      submitting--
    }
  }

  async function verifyQueueAndHistory(promptIds) {
    // Reap confirmed terminal IDs even if other jobs are still running.
    let pending = false
    for (const id of promptIds) {
      const history = await request(origin, '/history/' + id, { timeoutMs: 2000 })
      if (terminalHistory(history, id)) await unlink(join(journalDir, id))
      else pending = true
    }
    const queue = await request(origin, '/queue', { timeoutMs: 2000 })
    if (pending || !Array.isArray(queue.queue_pending) || !Array.isArray(queue.queue_running) ||
        queue.queue_pending.length || queue.queue_running.length) {
      throw drainPending('ComfyUI work has not reached a verified terminal state')
    }
  }

  async function sample({ purpose, resourceKey: key, claim }) {
    if (key !== resourceKey || !['idle', 'drain', 'reconcile', 'fault'].includes(purpose) ||
        (claim && (!Number.isSafeInteger(claim.generation) || claim.generation < 1)) ||
        (purpose === 'drain' && claim?.state !== 'draining') ||
        (purpose === 'reconcile' && claim?.state !== 'quarantined') ||
        (purpose === 'fault' && claim?.state !== 'held') ||
        (purpose === 'idle' && claim !== null)) {
      throw new Error('ComfyUI safety sample does not match the current Claim boundary')
    }
    if (purpose === 'fault') {
      if (typeof probeFault !== 'function') throw new Error('ComfyUI fault observation witness is unavailable')
      if (sampling || submitting > 0) throw drainPending('A ComfyUI submission or probe is still in flight')
      sampling = true
      try {
        const fault = await probeFault({ resourceKey, purpose, claim })
        const age = Date.now() - Date.parse(fault?.observedAt)
        if (fault?.resourceKey !== resourceKey || fault.faulted !== true ||
            typeof fault.observedAt !== 'string' || !Number.isFinite(age) || age < 0 || age > evidenceMaxAgeMs) {
          throw new Error('Independent ComfyUI fault evidence is invalid or stale')
        }
        return { safe: false, evidenceId: randomUUID(), observedAt: fault.observedAt }
      } finally {
        sampling = false
      }
    }
    if (claim) fencedThrough = Math.max(fencedThrough, claim.generation)
    if (sampling || submitting > 0) throw drainPending('A ComfyUI submission or probe is still in flight')
    sampling = true
    try {
      if (!workerLifecycle && purpose !== 'reconcile') await requireExclusiveIngress()
      const promptIds = await readdir(journalDir)
      if (promptIds.some(id => !promptName.test(id))) throw new Error('Invalid ComfyUI submission journal entry')
      if (workerLifecycle && purpose === 'idle' && promptIds.length) {
        throw drainPending('Unresolved managed ComfyUI work requires reconciliation')
      }
      let backendError
      const verifyWork = async () => {
        try {
          if (workerLifecycle || purpose === 'reconcile') await requireExclusiveIngress()
          await verifyQueueAndHistory(promptIds)
        } catch (error) {
          throw drainPending('ComfyUI ingress, queue or job history is unconfirmed', error)
        }
      }
      if (!workerLifecycle) {
        try {
          await verifyWork()
        } catch (error) {
          if (purpose !== 'reconcile') throw error
          backendError = error
        }
      }

      // Sample the device only after closing admission and checking terminal work.
      const input = { resourceKey, purpose, claim }
      const evidence = workerLifecycle
        ? await workerLifecycle.sample(input, verifyWork, promptIds.length > 0)
        : await probeDevice(input)
      const age = Date.now() - Date.parse(evidence?.observedAt)
      if (evidence?.resourceKey !== resourceKey || evidence.idle !== true || typeof evidence.observedAt !== 'string' ||
          !Number.isFinite(age) || age < 0 || age > evidenceMaxAgeMs) {
        throw drainPending('Current idle evidence for the bound GPU is unavailable')
      }
      if (backendError || (workerLifecycle && purpose === 'reconcile')) {
        if (evidence.backendStopped !== true) {
          throw drainPending('Unconfirmed ComfyUI ingress or work requires verified backend shutdown', backendError)
        }
        // The witness must identify the previous backend and rule out a delayed POST.
        for (const id of await readdir(journalDir)) await unlink(join(journalDir, id))
      }
      return { safe: true, evidenceId: randomUUID(), observedAt: evidence.observedAt }
    } finally {
      sampling = false
    }
  }

  return { submit, sample }
}
