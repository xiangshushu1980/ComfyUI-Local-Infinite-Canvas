import { spawn } from 'node:child_process'
import { constants } from 'node:fs'
import { mkdir, open, readdir, rmdir } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openComfyWorkerScope } from './comfy-wsl-attestation.js'

const launcher = fileURLToPath(new URL('../../deploy/comfy-guarded.py', import.meta.url))
const claimId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

async function prepareScope(directory) {
  await mkdir(directory)
  let scope
  try {
    scope = await openComfyWorkerScope(directory)
    const membership = await open(join(directory, 'cgroup.procs'), constants.O_WRONLY | constants.O_NOFOLLOW)
    return { scope, membership, remove: () => rmdir(directory) }
  } catch (error) {
    await scope?.close()
    await rmdir(directory)
    throw error
  }
}

async function reserveLaunch(stateDir, name) {
  // The marker stays after retirement. A restarted controller cannot relaunch this Claim.
  const record = await open(join(stateDir, name), 'wx', 0o600)
  try {
    await record.sync()
  } finally {
    await record.close()
  }
  const parent = await open(stateDir, 'r')
  try {
    await parent.sync()
  } finally {
    await parent.close()
  }
}

export function createComfyWorkerSupervisor({
  resourceKey, gpuUuid, ingressToken, stateDir, scopeParent, python, comfyRoot, port, comfyArgs = [], workerEnv = {},
  allocateScope = prepareScope,
}) {
  if (![stateDir, scopeParent, python, comfyRoot].every(path => typeof path === 'string' && isAbsolute(path)) ||
      !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Expected absolute worker paths and a loopback port')
  }

  function launchName(claim) {
    if (claim?.resourceKey !== resourceKey || !claimId.test(claim?.id) ||
        !Number.isSafeInteger(claim.generation) || claim.generation < 1 ||
        claim.workload !== 'comfyui') throw new Error('Invalid ComfyUI Claim for this worker')
    return 'comfy-' + claim.id + '-' + claim.generation
  }

  async function start(claim) {
    if (claim?.state !== 'held') {
      throw new Error('Expected a held ComfyUI Claim for this worker')
    }
    const name = launchName(claim)
    await reserveLaunch(stateDir, name)
    const { scope, membership, remove } = await allocateScope(join(scopeParent, name))
    let child
    try {
      // Core credentials belong to the supervisor, never to custom nodes.
      const environment = { ...process.env, ...workerEnv }
      for (const name of Object.keys(environment)) {
        if (/^(HIVE_RESOURCE_|HIVE_COMFY_|RESOURCE_CORE_|GATEWAY_TOKEN|CREDENTIALS_DIRECTORY)/.test(name)) delete environment[name]
      }
      child = spawn(python, ['-I', '-B', launcher, '--comfy-root', comfyRoot, '--port', String(port), '--', ...comfyArgs], {
        env: {
          ...environment,
          HIVE_COMFY_RESOURCE_KEY: resourceKey,
          HIVE_COMFY_GPU_UUID: gpuUuid,
          HIVE_COMFY_INGRESS_TOKEN: ingressToken,
          HIVE_COMFY_SCOPE_FD: '3',
          HIVE_COMFY_ADMISSION_FD: '4',
        },
        stdio: ['ignore', 'inherit', 'inherit', membership.fd, 'pipe'],
      })
    } catch (error) {
      await Promise.all([membership.close(), scope.close()])
      await remove()
      throw error
    }

    const admission = child.stdio[4]
    let sealed = false
    let sealing
    function closeAdmission(retire) {
      sealing ??= new Promise(resolve => {
        const closed = () => {
          sealed = true
          resolve()
        }
        if (!admission || admission.closed) closed()
        else {
          admission.once('close', closed)
          if (retire) admission.end('R')
          else admission.destroy()
        }
      })
      return sealing
    }
    const seal = () => closeAdmission(false)
    const retire = () => { void closeAdmission(true) }
    admission?.on('error', () => { void seal() })
    const exited = new Promise(resolve => {
      child.once('error', error => { void seal(); resolve({ error }) })
      child.once('exit', (code, signal) => { void seal(); resolve({ code, signal }) })
    })

    try {
      await membership.close()
    } catch (error) {
      await seal()
      await scope.close()
      throw error
    }
    // Release the retained scope after the caller has finished consuming its evidence.
    async function dispose() {
      if (!sealed || !await scope.isEmpty()) throw new Error('Worker scope has not sealed and drained')
      await remove()
      await scope.close()
    }
    return { pid: child.pid, scope, seal, retire, isSealed: () => sealed, exited, dispose }
  }

  start.hasLaunchRecord = async claim => (await readdir(stateDir)).includes(launchName(claim))
  return start
}
