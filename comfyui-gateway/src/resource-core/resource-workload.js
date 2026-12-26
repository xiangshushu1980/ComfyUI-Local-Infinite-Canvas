import { randomUUID } from 'node:crypto'
import { claimCAS, claimResourceKey, ownsHeldClaim, validateClaim } from './resource-core-client.js'

export function createResourceWorkload(core, { host, resource, workload, mode, principal }) {
  const key = claimResourceKey(host, resource)
  const scope = { host, resource }

  function requireCurrent(current, { id, generation }) {
    if (!ownsHeldClaim(current, { id, principal, workload, mode }) || current.resourceKey !== key ||
        (generation !== undefined && current.generation !== generation)) {
      throw Object.assign(new Error('Claim and requested mode are no longer confirmed by the Core'), {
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
    async acquire({ context, ttlMs, operationId = randomUUID() } = {}) {
      const receipt = await core.mutate('claims/request', { ...scope, mode, workload, ttlMs, context: coreContext(context) }, operationId)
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
