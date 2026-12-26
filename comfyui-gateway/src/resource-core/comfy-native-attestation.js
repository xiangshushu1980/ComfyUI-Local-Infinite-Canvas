import { execFile } from 'node:child_process'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { platform, release } from 'node:os'
import { promisify } from 'node:util'
import { requestJson } from './resource-core-client.js'

const gpuUuidFormat = /^GPU-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const workerIdFormat = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const policy = 'hive-comfy-submit-v1'
const exec = promisify(execFile)

export function createComfyIngressCheck({ comfyBase, resourceKey, gpuUuid, token, request = requestJson }) {
  if (!gpuUuidFormat.test(gpuUuid) || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) {
    throw new Error('A physical GPU UUID and a dedicated ingress credential are required')
  }
  let pinnedWorker
  return async ({ resourceKey: key }) => {
    if (key !== resourceKey) return false
    const nonce = randomBytes(16).toString('hex')
    const proof = await request(comfyBase, '/__hive/comfy-ingress/' + nonce, { timeoutMs: 2000 })
    if (proof.policy !== policy || proof.resourceKey !== key || proof.gpuUuid !== gpuUuid ||
        proof.nonce !== nonce || !workerIdFormat.test(proof.workerId) || !/^[0-9a-f]{64}$/.test(proof.signature)) {
      return false
    }
    const expected = createHmac('sha256', token).update([policy, key, gpuUuid, nonce, proof.workerId].join('\n')).digest()
    if (!timingSafeEqual(expected, Buffer.from(proof.signature, 'hex'))) return false
    if (pinnedWorker && pinnedWorker !== proof.workerId) return false
    pinnedWorker = proof.workerId
    return true
  }
}

export function createNativeNvidiaProbe({
  resourceKey, gpuUuid, os = platform(), kernel = release(), execute = exec,
}) {
  if (os !== 'linux' || /microsoft|wsl/i.test(kernel)) {
    throw Object.assign(new Error('Native NVIDIA idle evidence is unavailable on WSL or non-Linux hosts'), {
      code: 'GPU_EVIDENCE_UNSUPPORTED',
    })
  }
  const index = /^[a-z0-9][a-z0-9._:-]{0,127}\/gpu:(0|[1-9][0-9]*)$/.exec(resourceKey)?.[1]
  if (!index || !gpuUuidFormat.test(gpuUuid)) throw new Error('A concrete GPU index and physical UUID are required')

  async function query(...args) {
    const { stdout, stderr } = await execute('nvidia-smi', ['--id=' + gpuUuid, ...args], {
      timeout: 1800, maxBuffer: 256 * 1024,
    })
    if (stderr.trim()) throw new Error('NVIDIA device evidence contains diagnostics')
    return stdout.trim()
  }

  return async ({ resourceKey: key }) => {
    if (key !== resourceKey) throw new Error('NVIDIA proof requested for the wrong resource')
    const observedAt = new Date().toISOString()
    const identity = await query('--query-gpu=index,uuid', '--format=csv,noheader,nounits')
    if (identity.split(',').map(field => field.trim()).join(',') !== [index, gpuUuid].join(',')) {
      return { resourceKey, observedAt, idle: false }
    }

    // Use the full driver process table, including graphics clients. Require the
    // supported empty XML shape and positive memory/display evidence for this GPU.
    const xml = await query('--query', '--xml-format')
    const matches = [...xml.matchAll(/<gpu id="[^"]+">([\s\S]*?)<\/gpu>/g)]
    const gpu = matches[0]?.[1] ?? ''
    const uuid = /<uuid>([^<]+)<\/uuid>/.exec(gpu)?.[1]
    const framebuffer = /<fb_memory_usage>([\s\S]*?)<\/fb_memory_usage>/.exec(gpu)?.[1] ?? ''
    const idle = /<nvidia_smi_log>[\s\S]*<\/nvidia_smi_log>$/.test(xml) && matches.length === 1 && uuid === gpuUuid &&
      /<processes>\s*<\/processes>/.test(gpu) &&
      /<used>0 MiB<\/used>/.test(framebuffer) &&
      /<display_active>Disabled<\/display_active>/.test(gpu)
    return { resourceKey, observedAt, idle }
  }
}
