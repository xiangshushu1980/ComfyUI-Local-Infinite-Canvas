import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { createServer as createHttpServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline'
import { createCoreClient } from '../src/resource-core/resource-core-client.js'
import { createResourceAdapter } from '../src/resource-core/resource-adapter.js'
import { createComfyResourceProvider } from '../src/resource-core/comfy-resource-provider.js'
import test from 'node:test'

const here = path.dirname(fileURLToPath(import.meta.url))
const gatewayRoot = path.resolve(here, '..')
const hivemindRoot = process.env.HIVEMIND_R2_WORKTREE || '/home/sean/.codex/worktrees/war-218-r2/hivemind'
const moduleRoot = path.join(hivemindRoot, 'server/resource-daemon-go')
const childPath = path.join(here, 'fixtures/r2c-runtime-child.mjs')
const probePath = path.join(gatewayRoot, 'test/fixtures/resource-core-probe.js')
const key = 'r2c-test/gpu:0'
const tokens = { 'r2c-owner-a': 'gateway-a', 'r2c-owner-b': 'gateway-b', 'r2c-adapter-token': 'adapter:r2c' }

async function freePort() {
  const server = createServer()
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  await new Promise(resolve => server.close(resolve))
  return port
}

async function createClaimBarrierProxy(upstream) {
  let barrier = null
  const server = createHttpServer(async (request, response) => {
    try {
      const chunks = []
      for await (const chunk of request) chunks.push(chunk)
      const body = Buffer.concat(chunks)
      if (barrier && request.method === 'POST' && new URL(request.url, upstream).pathname.endsWith('/claims/request')) {
        const active = barrier
        active.arrivals += 1
        if (active.arrivals === 2) {
          clearTimeout(active.timeout)
          active.resolvePair()
          active.release()
          barrier = null
        }
        await active.gate
      }
      const target = new URL(request.url, upstream)
      const result = await fetch(target, {
        method: request.method,
        headers: { authorization: request.headers.authorization || '', 'content-type': request.headers['content-type'] || 'application/json' },
        ...(['GET', 'HEAD'].includes(request.method) ? {} : { body }),
      })
      response.writeHead(result.status, { 'content-type': result.headers.get('content-type') || 'application/json' })
      response.end(Buffer.from(await result.arrayBuffer()))
    } catch (error) {
      response.writeHead(502, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ error: error.message }))
    }
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`
  return {
    url,
    arm() {
      let release
      let resolvePair
      let rejectPair
      const gate = new Promise(resolve => { release = resolve })
      const bothArrived = new Promise((resolve, reject) => { resolvePair = resolve; rejectPair = reject })
      const active = { arrivals: 0, gate, release, resolvePair, rejectPair, timeout: null }
      active.timeout = setTimeout(() => {
        if (barrier !== active) return
        barrier = null
        active.release()
        active.rejectPair(new Error('Both Runtime processes did not reach the claims/request barrier'))
      }, 10000)
      barrier = active
      return bothArrived
    },
    close: () => new Promise(resolve => server.close(resolve)),
  }
}

async function eventually(fn, timeoutMs = 10000) {
  const until = Date.now() + timeoutMs
  let last
  while (Date.now() < until) {
    try { return await fn() } catch (error) { last = error; await new Promise(resolve => setTimeout(resolve, 30)) }
  }
  throw last || new Error('Timed out waiting for Resource Core')
}

function linesFor(child) {
  const queue = []
  const waiters = []
  const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity })
  rl.on('line', line => {
    let value
    try { value = JSON.parse(line) } catch { return }
    const waiter = waiters.shift()
    if (waiter) waiter(value)
    else queue.push(value)
  })
  return {
    next: () => queue.length ? Promise.resolve(queue.shift()) : new Promise(resolve => waiters.push(resolve)),
    close: () => rl.close(),
  }
}

function spawnRuntime(coreUrl, dataDir, ownerToken) {
  const child = spawn(process.execPath, [childPath], {
    cwd: gatewayRoot,
    env: { ...process.env, R2C_CORE_URL: coreUrl, R2C_DATA_DIR: dataDir, R2C_OWNER_TOKEN: ownerToken, R2C_PROBE_MODULE: probePath },
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  const stream = linesFor(child)
  const stderr = []
  child.stderr.on('data', chunk => stderr.push(String(chunk)))
  child.sendCommand = command => child.stdin.write(JSON.stringify(command) + '\n')
  child.next = stream.next
  child.closeInput = () => child.stdin.end()
  child.closeReader = stream.close
  child.stderrText = () => stderr.join('')
  return child
}

async function coreRequest(coreUrl, token, route, { method = 'GET', body } = {}) {
  const response = await fetch(new URL('/api/core/' + route, coreUrl), {
    method, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await response.json()
  return { status: response.status, payload }
}

test('R2-C independent Runtime processes preserve Core arbitration, drain, fencing and restart recovery', async t => {
  const scratch = await mkdtemp(path.join(os.tmpdir(), 'war218-r2c-core-'))
  t.after(() => rm(scratch, { recursive: true, force: true }))
  const clients = []
  let claimBarrierProxy
  t.after(async () => {
    for (const child of clients) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      child.closeInput()
      child.closeReader()
    }
    await claimBarrierProxy?.close()
  })
  const binary = path.join(scratch, 'resource-core')
  const build = spawnSync('go', ['build', '-o', binary, '.'], { cwd: moduleRoot, encoding: 'utf8', timeout: 120000 })
  assert.equal(build.status, 0, build.stderr || build.stdout)

  const statePath = path.join(scratch, 'core-state.json')
  const homePath = path.join(scratch, 'home')
  const port = await freePort()
  const coreUrl = `http://127.0.0.1:${port}`
  let core
  const startCore = () => {
    core = spawn(binary, [], {
      cwd: scratch,
      env: {
        ...process.env,
        HOME: homePath,
        RESOURCE_CORE_STATE: statePath,
        RESOURCE_CORE_PID: path.join(scratch, 'core.pid'),
        RESOURCE_PORT: String(port),
        RESOURCE_CORE_CREDENTIALS: JSON.stringify(tokens),
        RESOURCE_CORE_ADAPTERS: JSON.stringify({ [key]: 'adapter:r2c' }),
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    const diagnostics = []
    core.stderr.on('data', chunk => diagnostics.push(String(chunk)))
    core.diagnostics = () => diagnostics.join('')
  }
  const stopCore = async signal => {
    if (!core || core.exitCode !== null) return
    core.kill(signal)
    await new Promise(resolve => core.once('exit', resolve))
  }
  startCore()
  await eventually(async () => {
    const result = await coreRequest(coreUrl, 'r2c-owner-a', 'identity')
    if (result.status !== 200) throw new Error(core.diagnostics())
    return result
  })
  t.after(() => stopCore('SIGTERM'))

  const dirA = path.join(scratch, 'runtime-a')
  const dirB = path.join(scratch, 'runtime-b')
  const a = spawnRuntime(coreUrl, dirA, 'r2c-owner-a')
  const b = spawnRuntime(coreUrl, dirB, 'r2c-owner-b')
  clients.push(a, b)
  assert.equal((await a.next()).event, 'ready')
  assert.equal((await b.next()).event, 'ready')

  // C1: an existing On-demand Claim reaches Core and returns the permitted Context.
  a.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'Agent A render', interruptible: false } })
  const held = await a.next()
  assert.equal(held.event, 'acquired', JSON.stringify(held))
  b.sendCommand({ type: 'run', mode: 'on-demand', context: { task: 'Agent B render' } })
  const wait = await b.next()
  assert.equal(wait.event, 'rejected')
  assert.equal(wait.code, 'CLAIM_WAIT')
  assert.equal(wait.body.conflicts[0].context, JSON.stringify({ task: 'Agent A render', interruptible: false }))

  // C2: after A's normal drain and Adapter finish, the same B intent may retry and run.
  a.sendCommand({ type: 'release' })
  assert.equal((await a.next()).event, 'completed')
  b.sendCommand({ type: 'run', mode: 'on-demand', context: { task: 'Agent B render' } })
  const bAcquired = await b.next()
  assert.equal(bAcquired.event, 'completed')

  // C3: Reserved remains protected from a different principal.
  a.sendCommand({ type: 'run', hold: true, mode: 'reserved', context: { task: 'reserved job' } })
  assert.equal((await a.next()).event, 'acquired')
  b.sendCommand({ type: 'run', mode: 'on-demand' })
  const protectedResult = await b.next()
  assert.equal(protectedResult.event, 'rejected')
  assert.equal(protectedResult.code, 'CLAIM_PROTECTED')
  a.sendCommand({ type: 'release' })
  assert.equal((await a.next()).event, 'completed')

  // C6: a draining Claim blocks new acquisition until exact fenced Adapter finish.
  a.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'drain fixture' } })
  const drainClaim = (await a.next()).claim
  const release = await coreRequest(coreUrl, 'r2c-owner-a', 'claims/release', {
    method: 'POST', body: {
      host: 'r2c-test', resource: 'gpu:0', claimId: drainClaim.id,
      generation: drainClaim.generation, expectedRevision: drainClaim.revision,
      operationId: 'r2c-release-' + Date.now(),
    },
  })
  assert.equal(release.status, 202)
  b.sendCommand({ type: 'run', mode: 'on-demand' })
  assert.equal((await b.next()).code, 'CLAIM_PROTECTED')
  const drainInspect = await coreRequest(coreUrl, 'r2c-adapter-token', 'claims?host=r2c-test&resource=gpu%3A0')
  assert.equal(drainInspect.payload.claim.state, 'draining')
  const finish = await coreRequest(coreUrl, 'r2c-adapter-token', 'transitions/finish', {
    method: 'POST', body: {
      host: 'r2c-test', resource: 'gpu:0', fence: drainInspect.payload.fence,
      transitionId: drainInspect.payload.transition.id, generation: drainInspect.payload.transition.fromGeneration,
      safe: true, evidenceId: 'r2c-drain-evidence-' + Date.now(), observedAt: new Date().toISOString(),
      operationId: 'r2c-finish-' + Date.now(),
    },
  })
  assert.equal(finish.status, 200)
  assert.equal(finish.payload.claim, null)
  a.kill('SIGKILL')
  await new Promise(resolve => a.once('exit', resolve))
  a.closeReader()

  // C5: two separate Node processes race the same empty Core resource; only one can hold it.
  claimBarrierProxy = await createClaimBarrierProxy(coreUrl)
  const cData = path.join(scratch, 'runtime-c')
  const dData = path.join(scratch, 'runtime-d')
  const c = spawnRuntime(claimBarrierProxy.url, cData, 'r2c-owner-a')
  const d = spawnRuntime(claimBarrierProxy.url, dData, 'r2c-owner-b')
  clients.push(c, d)
  await c.next(); await d.next()
  const bothAtClaimsRequest = claimBarrierProxy.arm()
  c.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'race C' } })
  d.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'race D' } })
  await bothAtClaimsRequest
  const cResult = c.next()
  const dResult = d.next()
  const [cOutcome, dOutcome] = await Promise.all([cResult, dResult])
  const first = [cOutcome, dOutcome].find(value => value.event === 'acquired')
  const losingResult = [cOutcome, dOutcome].find(value => value.event === 'rejected')
  assert.ok(first, JSON.stringify([cOutcome, dOutcome]))
  assert.ok(losingResult, JSON.stringify([cOutcome, dOutcome]))
  const winner = first.claim.owner === 'gateway-a' ? c : d
  const loser = winner === c ? d : c
  assert.equal(losingResult.event, 'rejected')
  assert.equal(losingResult.code, 'CLAIM_WAIT')
  winner.sendCommand({ type: 'release' })
  assert.equal((await winner.next()).event, 'completed')

  // C4: a true unsafe Adapter observation isolates the held Claim in Quarantine.
  const faultRuntime = spawnRuntime(coreUrl, path.join(scratch, 'runtime-fault'), 'r2c-owner-a')
  clients.push(faultRuntime)
  assert.equal((await faultRuntime.next()).event, 'ready')
  faultRuntime.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'fault fixture' } })
  const faultClaim = (await faultRuntime.next()).claim
  const adapterCore = createCoreClient({ base: coreUrl, token: 'r2c-adapter-token' })
  const faultJournal = path.join(scratch, 'fault-journal')
  await mkdir(faultJournal, { mode: 0o700 })
  let faultPurpose
  const faultProvider = createComfyResourceProvider(adapterCore, {
    host: 'r2c-test', resource: 'gpu:0', comfyBase: 'http://127.0.0.1:18190/', journalDir: faultJournal,
    checkExclusiveIngress: async () => true,
    probeDevice: async () => ({ resourceKey: key, idle: false, observedAt: new Date().toISOString() }),
    probeFault: async input => {
      faultPurpose = input.purpose
      assert.equal(input.claim.id, faultClaim.id)
      return { resourceKey: key, faulted: true, observedAt: new Date().toISOString() }
    },
  })
  const faultAdapter = createResourceAdapter(adapterCore, {
    host: 'r2c-test', resource: 'gpu:0', sample: input => faultProvider.sample(input),
  })
  const faultCommand = await faultAdapter.prepare('observe')
  assert.equal(faultPurpose, 'fault')
  assert.equal(faultCommand.body.safe, false)
  const fault = await faultAdapter.submit(faultCommand)
  assert.equal(fault.claim.state, 'quarantined')
  faultRuntime.kill('SIGKILL')
  await new Promise(resolve => faultRuntime.once('exit', resolve))
  faultRuntime.closeReader()

  const faultQuarantine = await coreRequest(coreUrl, 'r2c-adapter-token', 'claims?host=r2c-test&resource=gpu%3A0')
  assert.equal(faultQuarantine.payload.claim.state, 'quarantined')
  const faultReconcileId = 'r2c-fault-reconcile-' + Date.now()
  const faultReconcile = await coreRequest(coreUrl, 'r2c-adapter-token', 'resources/reconcile', {
    method: 'POST', body: {
      host: 'r2c-test', resource: 'gpu:0', fence: faultQuarantine.payload.fence,
      safe: true, evidenceId: faultReconcileId, observedAt: new Date().toISOString(), operationId: faultReconcileId,
    },
  })
  assert.equal(faultReconcile.status, 200)
  assert.equal(faultReconcile.payload.claim, null)

  // C6/C7: restart quarantines any uncertain Claim; no request bypasses quarantine or drain.
  const interruptedData = path.join(scratch, 'runtime-interrupted')
  const interruptedOwner = spawnRuntime(coreUrl, interruptedData, 'r2c-owner-a')
  clients.push(interruptedOwner)
  assert.equal((await interruptedOwner.next()).event, 'ready')
  interruptedOwner.sendCommand({ type: 'run', hold: true, mode: 'on-demand', context: { task: 'process interruption' } })
  const interruptionClaim = await interruptedOwner.next()
  assert.equal(interruptionClaim.event, 'acquired', JSON.stringify(interruptionClaim))
  interruptedOwner.kill('SIGKILL')
  await new Promise(resolve => interruptedOwner.once('exit', resolve))
  interruptedOwner.closeReader()
  await stopCore('SIGTERM')
  startCore()
  await eventually(async () => {
    const result = await coreRequest(coreUrl, 'r2c-owner-b', 'identity')
    if (result.status !== 200) throw new Error(core.diagnostics())
    return result
  })
  const interrupted = spawnRuntime(coreUrl, interruptedData, 'r2c-owner-a')
  clients.push(interrupted)
  assert.equal((await interrupted.next()).event, 'ready')
  interrupted.sendCommand({ type: 'run', mode: 'on-demand', context: { task: 'interrupted replay' } })
  const recovery = await interrupted.next()
  assert.equal(recovery.event, 'rejected')
  assert.ok(['CLAIM_NOT_OWNED_OR_UNAVAILABLE', 'RESOURCE_QUARANTINED'].includes(recovery.code))
  interrupted.closeInput()

  const quarantined = await coreRequest(coreUrl, 'r2c-adapter-token', 'claims?host=r2c-test&resource=gpu%3A0')
  assert.equal(quarantined.payload.claim.state, 'quarantined')
  const reconcile = await coreRequest(coreUrl, 'r2c-adapter-token', 'resources/reconcile', {
    method: 'POST', body: {
      host: 'r2c-test', resource: 'gpu:0', fence: quarantined.payload.fence,
      safe: true, evidenceId: 'r2c-reconcile-' + Date.now(), observedAt: new Date().toISOString(),
      operationId: 'r2c-reconcile-' + Date.now(),
    },
  })
  assert.equal(reconcile.status, 200)
  assert.equal(reconcile.payload.claim, null)
  b.sendCommand({ type: 'run', mode: 'on-demand', context: { task: 'post-reconcile' } })
  assert.equal((await b.next()).event, 'completed')

  for (const child of [b, c, d, interrupted]) {
    if (child.exitCode === null) child.kill('SIGTERM')
    child.closeInput()
    child.closeReader()
  }
})
