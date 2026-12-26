import { randomUUID } from 'node:crypto'
import { claimResourceKey } from './resource-core-client.js'

export function createResourceAdapter(core, { host, resource, sample }) {
  const resourceKey = claimResourceKey(host, resource)
  if (typeof sample !== 'function') throw new Error('Adapter requires a provider safety sampling function')

  const routes = new Map([
    ['observe', 'resources/observe'], ['finish', 'transitions/finish'], ['reconcile', 'resources/reconcile'],
  ])

  async function prepare(action, { transitionId, operationId = randomUUID() } = {}) {
    if (!routes.has(action)) throw new Error('Unknown Adapter action')
    const { claim, transition, fence } = await core.inspect(host, resource)
    if (typeof fence !== 'string' || !fence) throw new Error('Core did not return a bound Adapter fence')

    if (action === 'finish' && (!transitionId || transition?.id !== transitionId ||
        transition.state !== 'draining' || claim?.state !== 'draining')) {
      throw new Error('Requested drain transition is no longer pending')
    }
    if (action === 'reconcile' && claim?.state !== 'quarantined') {
      throw new Error('Resource is not quarantined')
    }
    const purpose = action === 'finish' ? 'drain' : action === 'reconcile' ? 'reconcile' : claim ? 'fault' : 'idle'
    const evidence = await sample({ purpose, resourceKey, claim, transition })
    if (!evidence || typeof evidence.safe !== 'boolean' ||
        typeof evidence.evidenceId !== 'string' || !evidence.evidenceId ||
        typeof evidence.observedAt !== 'string' || !Number.isFinite(Date.parse(evidence.observedAt))) {
      throw new Error('Provider did not return a timestamped safety observation')
    }
    if ((purpose === 'fault' && evidence.safe) || (purpose === 'reconcile' && !evidence.safe)) {
      throw new Error('Provider observation does not support this action')
    }

    const body = { host, resource, fence, safe: evidence.safe, evidenceId: evidence.evidenceId, observedAt: evidence.observedAt }
    if (action === 'finish') Object.assign(body, { transitionId, generation: transition.fromGeneration })
    return Object.freeze({ action, operationId, body: Object.freeze(body) })
  }

  async function prepareAdmission({ operationId = randomUUID() } = {}) {
    const { claim, fence } = await core.inspect(host, resource)
    if (typeof fence !== 'string' || !fence) throw new Error('Core did not return a bound Adapter fence')
    if (claim) return Object.freeze({ claim, command: null })

    const evidence = await sample({ purpose: 'idle', resourceKey, claim: null, transition: null })
    if (!evidence || evidence.safe !== true ||
        typeof evidence.evidenceId !== 'string' || !evidence.evidenceId ||
        typeof evidence.observedAt !== 'string' || !Number.isFinite(Date.parse(evidence.observedAt))) {
      throw new Error('Provider did not return fresh idle evidence for Claim admission')
    }
    const body = { host, resource, fence, safe: true, evidenceId: evidence.evidenceId, observedAt: evidence.observedAt }
    return Object.freeze({ claim: null, command: Object.freeze({ action: 'observe', operationId, body: Object.freeze(body) }) })
  }

  function submit(command) {
    const route = routes.get(command?.action)
    if (!route || command.body?.host !== host || command.body?.resource !== resource || !command.operationId) {
      throw new Error('Prepared Adapter command does not match this resource')
    }
    return core.mutate(route, command.body, command.operationId)
  }

  return { prepare, prepareAdmission, submit }
}
