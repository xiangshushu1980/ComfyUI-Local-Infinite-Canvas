import { constants } from 'node:fs'
import { lstat, open, statfs } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'

const cgroup2Magic = 0x63677270

// The supervisor must open this scope at worker creation and retain it until retirement.
// Never reopen a path after losing the original binding, even if its name is unchanged.
export async function openComfyWorkerScope(directory, { filesystemInfo = statfs } = {}) {
  if (!isAbsolute(directory)) throw new Error('Expected an absolute worker cgroup path')
  const path = join(directory, 'cgroup.events')
  const events = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  let identity
  try {
    identity = await events.stat({ bigint: true })
    if (!identity.isFile() || (await filesystemInfo('/proc/self/fd/' + events.fd)).type !== cgroup2Magic) {
      throw new Error('Expected a kernel cgroup v2 events file')
    }
  } catch (error) {
    await events.close()
    throw error
  }

  async function isEmpty() {
    try {
      const buffer = Buffer.alloc(1024)
      const { bytesRead } = await events.read(buffer, 0, buffer.length, 0)
      const current = await lstat(path, { bigint: true })
      if (current.dev !== identity.dev || current.ino !== identity.ino || bytesRead === buffer.length) return false
      const lines = buffer.toString('utf8', 0, bytesRead).split('\n')
      const populated = lines.filter(line => /^\s*populated(?:\s|$)/.test(line))
      return lines.at(-1) === '' && populated.length === 1 && populated[0] === 'populated 0'
    } catch {
      return false
    }
  }

  return { isEmpty, close: () => events.close() }
}

// The supervisor owns the one-way seal that prevents relaunch, PID migration and
// further admissions to the previous worker. This probe only observes its outcome.
export function createWslComfyExitProbe({
  resourceKey, gpuUuid, claimId, generation, scope, isSealed, sampleGpuCleanup,
}) {
  if (!resourceKey || !gpuUuid || !claimId || !Number.isSafeInteger(generation) || generation < 1 ||
      typeof scope?.isEmpty !== 'function' || typeof isSealed !== 'function' ||
      typeof sampleGpuCleanup !== 'function') {
    throw new Error('Expected a bound worker scope and independent GPU cleanup probe')
  }

  return async ({ resourceKey: key, purpose, claim }) => {
    const pending = () => ({ resourceKey, observedAt: new Date().toISOString(), idle: false, backendStopped: false })
    const expectedState = { drain: 'draining', reconcile: 'quarantined' }[purpose]
    if (key !== resourceKey || !expectedState || claim?.state !== expectedState ||
        claim.id !== claimId || claim.generation !== generation) return pending()

    async function stopped() {
      return await isSealed() === true && await scope.isEmpty() === true
    }

    if (!await stopped()) return pending()
    const startedAt = Date.now()
    const device = await sampleGpuCleanup({ resourceKey, gpuUuid, claimId, generation })
    const sampledAt = Date.parse(device?.observedAt)
    if (device?.resourceKey !== resourceKey || device.gpuUuid !== gpuUuid || device.idle !== true ||
        typeof device.observedAt !== 'string' || !Number.isFinite(sampledAt) ||
        sampledAt < startedAt || sampledAt > Date.now() ||
        !await stopped()) return pending()

    return { resourceKey, observedAt: device.observedAt, idle: true, backendStopped: true }
  }
}
