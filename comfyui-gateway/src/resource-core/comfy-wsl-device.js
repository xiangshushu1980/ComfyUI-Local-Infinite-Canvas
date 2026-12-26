// WSL exposes compute PIDs, not a complete Windows graphics process table.
// Worker cleanup also requires the original sealed descriptor and empty cgroup.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const exec = promisify(execFile)
async function query(uuid, fields) {
  const { stdout, stderr } = await exec('/usr/lib/wsl/lib/nvidia-smi',
    ['--id=' + uuid, fields, '--format=csv,noheader,nounits'], { timeout: 3000 })
  if (stderr.trim()) throw new Error('GPU query returned diagnostics')
  return stdout.trim()
}
export async function probeIdle({ resourceKey, gpuUuid }) {
  const index = /\/gpu:(\d+)$/.exec(resourceKey)?.[1]
  if (!index || !/^GPU-[0-9a-f-]{36}$/.test(gpuUuid)) throw new Error('Invalid GPU binding')
  const [device, processes] = await Promise.all([
    query(gpuUuid, '--query-gpu=index,uuid,utilization.gpu'),
    query(gpuUuid, '--query-compute-apps=gpu_uuid,pid'),
  ])
  const [actual, uuid, utilization] = device.split(',').map(field => field.trim())
  if (actual !== index || uuid !== gpuUuid || !/^\d+$/.test(utilization)) throw new Error('Unconfirmed GPU identity or metrics')
  return { resourceKey, gpuUuid, observedAt: new Date().toISOString(), idle: !processes && utilization === '0' }
}
export const sampleGpuCleanup = probeIdle
