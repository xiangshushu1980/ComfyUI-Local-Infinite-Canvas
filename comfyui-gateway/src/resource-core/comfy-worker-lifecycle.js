import { setTimeout as delay } from 'node:timers/promises'
import { createWslComfyExitProbe } from './comfy-wsl-attestation.js'

export function createComfyWorkerLifecycle({
  resourceKey, gpuUuid, start, createIngressCheck, probeIdle, sampleGpuCleanup, startupTimeoutMs = 8000,
}) {
  let active
  const pending = () => ({ resourceKey, idle: false })
  const matches = claim => active && claim?.id === active.claimId && claim.generation === active.generation

  async function begin(claim) {
    if (!active) {
      const checkIngress = createIngressCheck()
      const entry = { claimId: claim.id, generation: claim.generation, checkIngress }
      active = entry
      entry.started = start(claim)
      entry.ready = (async () => {
        const worker = await entry.started
        const deadline = performance.now() + startupTimeoutMs
        while (performance.now() < deadline && !worker.isSealed()) {
          try {
            if (await checkIngress({ resourceKey }) === true) return
          } catch {
            // The loopback listener may still be starting.
          }
          await delay(100)
        }
        throw new Error('The managed ComfyUI worker did not confirm ingress before startup timed out')
      })()
    }
    if (!matches(claim) || active.retiring) throw new Error('A different or retiring ComfyUI worker holds this device')
    try {
      await active.ready
    } catch (error) {
      if (start.hasLaunchRecord && await start.hasLaunchRecord(claim) === false) {
        active = undefined
      }
      throw error
    }
  }

  async function sample(request, verifyWork, hasJournalEntries) {
    const { claim, purpose } = request
    if (purpose === 'idle') return active ? pending() : probeIdle(request)
    if (!matches(claim)) {
      if (purpose === 'drain' && !active && !hasJournalEntries && start.hasLaunchRecord &&
          await start.hasLaunchRecord(claim) === false) return probeIdle(request)
      return pending()
    }
    const entry = active
    const worker = await entry.started
    if (purpose === 'drain' && !entry.retiring) {
      await verifyWork()
      entry.retiring = true
      worker.retire()
    }
    const probeExit = createWslComfyExitProbe({
      resourceKey, gpuUuid, claimId: entry.claimId, generation: entry.generation,
      scope: worker.scope, isSealed: worker.isSealed, sampleGpuCleanup,
    })
    return probeExit(request)
  }

  async function complete({ claimId, generation }) {
    if (matches({ id: claimId, generation })) {
      const worker = await active.started
      await worker.dispose()
      active = undefined
    }
  }

  return {
    begin, sample, complete,
    checkIngress: async input => active ? active.checkIngress(input) : false,
  }
}
