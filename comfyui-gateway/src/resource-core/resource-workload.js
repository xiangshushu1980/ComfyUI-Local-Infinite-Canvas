import { randomUUID } from 'node:crypto'
import { claimCAS, claimResourceKey, ownsHeldClaim, requestJson, validateClaim } from './resource-core-client.js'

export function createResourceWorkload(core, {
  host, resource, workload, principal,
  controllerUrl = process.env.HIVE_COMFY_CONTROLLER_URL,
  ownerToken = process.env.HIVE_RESOURCE_CORE_TOKEN,
}) {
  const key = claimResourceKey(host, resource)
  const scope = { host, resource }

  function requireCurrent(current, { id, generation }) {
    if (!ownsHeldClaim(current, { id, principal, workload }) || current.resourceKey !== key ||
        (generation !== undefined && current.generation !== generation)) {
      throw Object.assign(new Error('Claim is no longer confirmed by the Core'), {
        code: 'CLAIM_NOT_OWNED_OR_UNAVAILABLE',
      })
    }
    return current
  }

  function coreContext(context) {
    if (context === undefined || context === null) return context
    const value = typeof context === 'string' ? context : JSON.stringify(context)
    if (typeof value !== 'string' || Buffer.byteLength(value, 'utf8') > 2048) {
      throw new Error('Claim Context must encode to at most 2048 UTF-8 bytes')
    }
    return value
  }

  async function verify(expected) {
    return requireCurrent((await core.inspect(host, resource)).claim, expected)
  }

  return {
    requireCurrent,
    verify,
    async acquire({ context, ttlMs, mode = 'dynamic', operationId = randomUUID() } = {}) {
      const receipt = await core.mutate('claims/request', { ...scope, workload, mode, ttlMs, context: coreContext(context) }, operationId)
      try {
        validateClaim(receipt, key)
        return await verify(receipt)
      } catch (error) {
        throw Object.assign(error, { uncertain: true, operationId })
      }
    },
    async updateContext(claim, context, operationId) {
      await core.mutate('claims/context', { ...scope, ...claimCAS(requireCurrent(claim, claim)), context: coreContext(context) }, operationId)
      return verify(claim)
    },
    async beginWork(claim, workId, operationId = randomUUID()) {
      const response = await core.mutate('claims/begin-work', { ...scope, ...claimCAS(requireCurrent(claim, claim)), workId }, operationId)
      return requireCurrent(response.claim, response.claim)
    },
    async endWork(claim, workId, operationId = randomUUID()) {
      const current = requireCurrent(await verify(claim), claim)
      if (workload === 'comfyui') {
        if (!controllerUrl || !ownerToken) {
          throw Object.assign(new Error('ComfyUI work must end through its managed controller for terminal verification'), {
            code: 'COMFY_TERMINAL_VERIFICATION_REQUIRED',
          })
        }
        if (!Object.hasOwn(current.activeWorks || {}, workId)) throw Object.assign(new Error('ComfyUI work is not active'), { code: 'WORK_NOT_ACTIVE' })
        const response = await requestJson(controllerUrl, '/api/comfy/on-demand/end-work', {
          method: 'POST', token: ownerToken, body: {
            resourceKey: key, claimId: current.id, generation: current.generation,
            expectedRevision: current.revision, workId, operationId,
          },
        })
        if (response.terminal !== true) {
          throw Object.assign(new Error('ComfyUI work is not confirmed terminal; Claim remains Busy'), { code: 'COMFY_WORK_UNCONFIRMED' })
        }
        return response
      }
      const response = await core.mutate('claims/end-work', { ...scope, ...claimCAS(current), workId }, operationId)
      return requireCurrent(response.claim, response.claim)
    },
    async requestTakeover(current, { context, ttlMs, mode = 'dynamic', reason = '', operationId = randomUUID() } = {}) {
      validateClaim(current, key)
      const response = await core.mutate('claims/takeover', {
        ...scope, ...claimCAS(current), workload, mode, ttlMs, context: coreContext(context), reason,
      }, operationId)
      if (!response.transition || response.transition.kind !== 'takeover' || response.transition.fromClaimId !== current.id ||
          response.transition.fromGeneration !== current.generation || response.transition.state !== 'draining') {
        throw Object.assign(new Error('Takeover processing right was not confirmed'), { uncertain: true, operationId })
      }
      return response.transition
    },
    async appendContext(claim, message, operationId = randomUUID()) {
      return core.mutate('bulletin', { ...scope, ...claimCAS(requireCurrent(claim, claim)), type: 'resource_usage', message }, operationId)
    },
    async prepareRelease(expected, operationId = randomUUID()) {
      return Object.freeze({ ...scope, ...claimCAS(await verify(expected)), operationId })
    },
    async release(intent) {
      const { operationId, ...body } = intent
      if (body.host !== host || body.resource !== resource || !operationId) {
        throw new Error('Release intent does not match the workload resource')
      }
      const response = await core.mutate('claims/release', body, operationId)
      const { transition } = response
      if (!transition || transition.fromClaimId !== body.claimId || typeof transition.id !== 'string' || !transition.id ||
          transition.state !== 'draining') {
        throw Object.assign(new Error('Release transition not confirmed'), { uncertain: true, operationId })
      }
      return { status: 'draining', transitionId: transition.id }
    },
  }
}
