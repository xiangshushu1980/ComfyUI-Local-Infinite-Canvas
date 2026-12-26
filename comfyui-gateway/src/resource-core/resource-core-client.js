import { randomUUID, createHash } from 'node:crypto'

export const defaultCoreBase = () => `http://127.0.0.1:${process.env.HIVE_RESOURCE_PORT || 3190}`

export async function requestJson(base, path, { method = 'GET', body, timeoutMs = 10000, token, signal } = {}) {
  try {
    const timeout = AbortSignal.timeout(timeoutMs)
    const response = await fetch(new URL(path, base), {
      method, redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const data = await response.json()
    if (!response.ok) {
      throw Object.assign(new Error(data?.error || `HTTP ${response.status}`), {
        status: response.status, code: data?.code, body: data, definitive: response.status >= 400 && response.status < 500,
      })
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid JSON object response')
    return data
  } catch (error) {
    error.uncertain = method !== 'GET' && !error.definitive
    throw error
  }
}

export function claimResourceKey(host, resource) {
  const part = /^[a-z0-9][a-z0-9._:-]{0,127}$/
  if (typeof host !== 'string' || typeof resource !== 'string' ||
      !part.test(host) || !part.test(resource) || ['gpu:exclusive', 'gpu:shared'].includes(resource)) {
    throw new Error('Expected a canonical host and a concrete resource')
  }
  return `${host}/${resource}`
}

export function validateClaim(claim, key) {
  if (!claim || typeof claim.id !== 'string' || !claim.id || claim.resourceKey !== key ||
      typeof claim.owner !== 'string' || !claim.owner || typeof claim.workload !== 'string' || !claim.workload ||
      !['dynamic', 'work', undefined].includes(claim.mode) || !['idle', 'busy', undefined].includes(claim.workState) ||
      !['held', 'draining', 'quarantined'].includes(claim.state) ||
      !Number.isSafeInteger(claim.generation) || claim.generation < 1 ||
      !Number.isSafeInteger(claim.revision) || claim.revision < 1 ||
      (claim.expiresAt !== undefined && !Number.isFinite(Date.parse(claim.expiresAt)))) {
    throw new Error('Invalid Core Claim')
  }
  return claim
}

export function ownsHeldClaim(claim, { id, principal, workload, sessionSecret }) {
  const binding = typeof sessionSecret === 'string' && sessionSecret
    ? createHash('sha256').update(sessionSecret).digest('hex') : undefined
  return Boolean(claim && claim.sessionBinding === binding && claim.id === id && claim.owner === principal && claim.workload === workload &&
    claim.state === 'held' &&
    (claim.expiresAt === undefined || Date.parse(claim.expiresAt) > Date.now()))
}

export function claimCAS(claim) {
  return { claimId: claim.id, generation: claim.generation, expectedRevision: claim.revision }
}

export function createCoreClient({
  base = defaultCoreBase(), request = requestJson, token = process.env.HIVE_RESOURCE_CORE_TOKEN, timeoutMs,
} = {}) {
  async function call(method, path, body) {
    if (!token) throw Object.assign(new Error('HIVE_RESOURCE_CORE_TOKEN is required'), { definitive: true })
    return request(base, '/api/core/' + path, { method, body, token, timeoutMs })
  }
  return {
    async identity() {
      const { principal } = await call('GET', 'identity')
      if (typeof principal !== 'string' || !principal) throw new Error('Invalid Core principal')
      return principal
    },
    async claims() {
      const { claims } = await call('GET', 'claims')
      if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw new Error('Invalid Core Claim list')
      for (const [key, claim] of Object.entries(claims)) validateClaim(claim, key)
      return claims
    },
    async inspect(host, resource) {
      const key = claimResourceKey(host, resource)
      const result = await call('GET', 'claims?' + new URLSearchParams({ host, resource }))
      if (result.resourceKey !== key) throw new Error('Core resource does not match the request')
      if (result.claim !== null) validateClaim(result.claim, key)
      return result
    },
    get: path => call('GET', path),
    async mutate(path, fields, operationId = randomUUID()) {
      try {
        return await call('POST', path, { ...fields, operationId })
      } catch (error) {
        error.operationId = operationId
        throw error
      }
    },
  }
}
