import readline from 'node:readline'
import { createClaimRuntime } from '../../src/resource-core/claim-runtime.js'

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
let releaseHold
let releaseGate
let pendingRun

function send(value) {
  process.stdout.write(JSON.stringify(value) + '\n')
}

function createRuntime() {
  return createClaimRuntime({
    dataDir: process.env.R2C_DATA_DIR,
    env: {
      HIVE_RESOURCE_CORE_URL: process.env.R2C_CORE_URL,
      HIVE_RESOURCE_CORE_TOKEN: process.env.R2C_OWNER_TOKEN,
      HIVE_RESOURCE_CORE_ADAPTER_TOKEN: 'r2c-adapter-token',
      HIVE_RESOURCE_HOST: 'r2c-test',
      HIVE_RESOURCE_GPU: 'gpu:0',
      HIVE_COMFY_GPU_UUID: 'GPU-12345678-1234-1234-1234-123456789abc',
      HIVE_COMFY_INGRESS_TOKEN: 'abcdefghijklmnopqrstuvwxyz012345',
      HIVE_COMFY_ROOT: '/tmp/r2c-comfy-fixture',
      HIVE_COMFY_PYTHON: '/usr/bin/python3',
      HIVE_COMFY_CGROUP_PARENT: '/sys/fs/cgroup/r2c-fixture',
      HIVE_COMFY_GPU_PROBE_MODULE: process.env.R2C_PROBE_MODULE,
      HIVE_COMFY_WORKER_PORT: '18189',
      HIVE_RESOURCE_RESERVED_TTL_MS: '30000',
    },
    supervisorFactory: () => async () => ({ isSealed: () => false }),
    lifecycleFactory: () => ({
      begin: async () => {},
      sample: async ({ resourceKey }) => ({ resourceKey, idle: true, observedAt: new Date().toISOString(), backendStopped: true }),
      complete: async () => {},
      checkIngress: async () => true,
    }),
    comfyRequest: async (_base, endpoint) => {
      if (endpoint === '/queue') return { queue_pending: [], queue_running: [] }
      throw new Error('Unexpected synthetic ComfyUI endpoint ' + endpoint)
    },
  })
}

const runtime = createRuntime()

async function run(command) {
  try {
    const result = await runtime.run({ mode: command.mode, context: command.context || {} }, async ({ claim }) => {
      if (command.hold) {
        send({ event: 'acquired', claim })
        await new Promise(resolve => { releaseHold = resolve })
      }
      return claim.id
    })
    send({ event: 'completed', result })
  } catch (error) {
    send({ event: 'rejected', code: error.code, status: error.status, body: error.body, message: error.message })
  }
}

input.on('line', line => {
  let command
  try { command = JSON.parse(line) } catch { return }
  if (command.type === 'run' && !pendingRun) {
    pendingRun = run(command).finally(() => { pendingRun = null })
  } else if (command.type === 'release' && releaseHold) {
    releaseHold()
    releaseHold = null
  }
})

send({ event: 'ready', pid: process.pid })
