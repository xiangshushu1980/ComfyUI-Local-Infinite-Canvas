// Usage: WEB_DIST=<isolated Vite build> PLAYWRIGHT_CORE=<module> node e2e.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {setTimeout: sleep} = require('node:timers/promises');
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const root = path.resolve(__dirname, '../../..');
const dist = fs.realpathSync(process.env.WEB_DIST);
const agentDir = path.join(root, 'infinite-canvas/canvas-agent');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'war118-e2e-'));
const projects = ['war118-A', 'war118-B'];
const origin = 'http://canvas.localhost';
const start = Date.now();
const evidence = {checks: []};
async function until(f) {
    let last;
    for (let i = 0; i < 100; i++) {
        try { const value = await f(); if (value) return value; }
        catch (error) { last = error; }
        await sleep(100);
    }
    throw last || new Error('waiting for browser/agent timed out');
}
async function port() {
    const server = net.createServer();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const n = server.address().port;
    await new Promise(resolve => server.close(resolve));
    return n;
}
function disk(page) {
    return page.evaluate(async () => {
        const db = await new Promise(resolve => {const r = indexedDB.open('infinite-canvas'); r.onsuccess = () => resolve(r.result);});
        try {
            const raw = await new Promise(resolve => {
                const r = db.transaction('app_state').objectStore('app_state').get('infinite-canvas:canvas_store_v2');
                r.onsuccess = () => resolve(r.result);
            });
            const {state, storageRevision} = JSON.parse(raw);
            return {storageRevision, projects: Object.fromEntries(state.projects.map(p => [p.id, p.nodes.map(n => n.id)]))};
        } finally { db.close(); }
    });
}
(async () => {
    let browser, agent;
    try {
        const listen = await port();
        const url = 'http://127.0.0.1:' + listen;
        agent = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
            cwd: agentDir, env: {...process.env, HOME: tmp, PORT: String(listen), npm_config_offline: 'true'}, stdio: 'ignore', detached: true
        });
        await until(async () => (await fetch(url + '/health')).ok);
        const {token} = JSON.parse(fs.readFileSync(path.join(tmp, '.infinite-canvas/canvas-agent.json')));
        const headers = {'content-type': 'application/json', 'x-canvas-agent-token': token};
        async function api(name, target, input = {}) {
            const r = await fetch(url + '/api/tools', {method: 'POST', headers, body: JSON.stringify({name, target, input})});
            return {status: r.status, ...await r.json()};
        }
        browser = await chromium.launch({executablePath: process.env.CHROMIUM, args: ['--disable-gpu', '--disable-background-networking', '--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessPermissionPrompt,PrivateNetworkAccessChecks']});
        async function fresh() {
            const ctx = await browser.newContext({serviceWorkers: 'block'});
            await ctx.route('**/*', route => {
                const u = new URL(route.request().url());
                if (u.origin === url) return route.continue();
                if (u.origin !== origin) return route.abort();
                if (u.pathname === '/seed') return route.fulfill({contentType: 'text/html', body: '<html></html>'});
                const file = path.resolve(dist, '.' + (u.pathname.startsWith('/canvas/') ? '/index.html' : u.pathname));
                if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({status: 404, body: ''});
                return route.fulfill({path: file});
            });
            const seed = await ctx.newPage();
            await seed.goto(origin + '/seed');
            await seed.evaluate(async ids => {
                const db = await new Promise(resolve => {
                    const r = indexedDB.open('infinite-canvas', 2);
                    r.onupgradeneeded = () => r.result.createObjectStore('app_state');
                    r.onsuccess = () => resolve(r.result);
                });
                const projects = ids.map(id => ({id, title: id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), nodes: [], connections: [], chatSessions: [], activeChatId: null, viewport: {x: 0, y: 0, zoom: 1}}));
                await new Promise((resolve, reject) => {
                    const tx = db.transaction('app_state', 'readwrite');
                    tx.objectStore('app_state').put(JSON.stringify({storageRevision: 1, version: 0, state: {projects, deletedProjects: []}}), 'infinite-canvas:canvas_store_v2');
                    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
                });
                db.close();
            }, projects);
            await seed.close();
            return ctx;
        }
        async function open(ctx, projectId) {
            const page = await ctx.newPage();
            await page.goto(origin + '/canvas/' + projectId + '#agentUrl=' + encodeURIComponent(url) + '&agentToken=' + token, {waitUntil: 'domcontentloaded'});
            const clientId = await until(() => page.evaluate(() => sessionStorage.getItem('canvas-agent-client-id')));
            const target = {projectId, clientId};
            await until(async () => (await api('canvas_get_state', target)).result?.projectId === projectId);
            return {page, target};
        }
        const a = await open(await fresh(), projects[0]);
        const bContext = await fresh();
        const b = await open(bContext, projects[1]);
        const unauthorized = await fetch(url + '/api/canvases');
        assert.equal(unauthorized.status, 401);
        const discovery = await fetch(url + '/api/canvases', {headers}).then(r => r.json());
        for (const {target} of [a, b]) assert.ok(discovery.canvases.some(item => item.clientId === target.clientId && item.projectId === target.projectId));
        evidence.checks.push({case: 'authenticated discovery', unauthorizedStatus: unauthorized.status, canvases: discovery.canvases});
        await b.page.bringToFront();
        const before = await Promise.all([disk(a.page), disk(b.page)]);
        const writes = Promise.all([a, b].map(async ({target}, i) => {
            const r = await api('canvas_create_text_node', target, {text: 'WAR118-' + i});
            assert.equal(r.ok, true, r.error);
            return {target, status: r.status, projectId: r.result.projectId, revision: r.result.persistedRevision, id: r.result.nodes[0].id};
        }));
        const focusOrder = [];
        for (const client of [a, b, a]) {
            await client.page.bringToFront();
            const activated = await fetch(url + '/canvas/activate?clientId=' + client.target.clientId, {method: 'POST', headers, body: JSON.stringify({clientId: client.target.clientId})});
            assert.equal(activated.ok, true);
            focusOrder.push(client.target.clientId);
        }
        const received = await writes;
        const after = await Promise.all([disk(a.page), disk(b.page)]);
        for (const [i, {target}] of [a, b].entries()) {
            const state = await api('canvas_get_state', target);
            assert.equal(state.result.clientId, target.clientId);
            assert.equal(received[i].projectId, target.projectId);
            assert.deepEqual(after[i].projects[target.projectId], [received[i].id]);
            assert.deepEqual(after[i].projects[projects[1-i]], []);
            assert.equal(after[i].storageRevision, received[i].revision);
            assert.deepEqual(state.result.nodes.map(n => n.id), [received[i].id]);
        }
        evidence.checks.push({case: 'parallel POST and durable readback, two storage contexts', before, focusOrder, received, after});
        const deniedNavigation = await api('site_navigate', a.target, {path: '/canvas/' + projects[1]});
        assert.equal(deniedNavigation.status, 400);
        assert.equal(new URL(a.page.url()).pathname, '/canvas/' + projects[0]);
        evidence.checks.push({case: 'pinned target forbids navigation before side effect', response: deniedNavigation});
        const duplicate = await open(bContext, projects[1]);
        const bad = [{projectId: projects[1]}, {projectId: projects[0], clientId: b.target.clientId}, {projectId: 'absent'}];
        for (const target of bad) {
            const response = await api('canvas_create_text_node', target, {text: 'must not persist'});
            assert.equal(response.ok, false);
            evidence.checks.push({case: 'target rejection', target, response});
        }
        const race = await Promise.all([b, duplicate].map(({target}, i) => api('canvas_create_text_node', target, {text: 'CAS-' + i})));
        assert.equal(race.filter(r => r.ok).length, 1);
        assert.match(race.find(r => !r.ok).error, /冲突|版本|revision/i);
        const final = await disk(b.page);
        assert.equal(final.storageRevision, after[1].storageRevision + 1);
        assert.equal(final.projects[projects[1]].length, 2);
        assert.deepEqual(final.projects[projects[0]], []);
        evidence.checks.push({case: 'shared IndexedDB CAS', responses: race.map(r => ({status: r.status, ok: r.ok, error: r.error, revision: r.result?.persistedRevision})), final});
        await duplicate.page.close();
        const stale = await api('canvas_create_text_node', duplicate.target, {text: 'stale'});
        assert.equal(stale.ok, false);
        assert.deepEqual(await disk(b.page), final);
        evidence.checks.push({case: 'disconnected pinned client', response: stale});
        const reopened = await open(bContext, projects[1]);
        assert.notEqual(reopened.target.clientId, duplicate.target.clientId);
        const reopenedState = await api('canvas_get_state', reopened.target);
        assert.deepEqual(reopenedState.result.nodes.map(n => n.id).sort(), [...final.projects[projects[1]]].sort());
        evidence.checks.push({case: 'new tab reopens durable project', newTarget: reopened.target, ids: reopenedState.result.nodes.map(n => n.id)});
        const shared = await fresh();
        const sharedA = await open(shared, projects[0]);
        const sharedB = await open(shared, projects[1]);
        const sharedTargets = [sharedA, sharedB];
        const parallel = await Promise.all(sharedTargets.map(({target}) => api('canvas_create_text_node', target, {text: 'shared profile ' + target.projectId})));
        const winner = parallel.findIndex(r => r.ok);
        assert.equal(parallel.filter(r => r.ok).length, 1);
        const loser = 1 - winner;
        assert.match(parallel[loser].error, /冲突|版本|revision/i);
        const durable = await disk(sharedA.page);
        assert.deepEqual(durable.projects[projects[winner]], parallel[winner].result.nodes.map(n => n.id));
        assert.deepEqual(durable.projects[projects[loser]], []);
        await sharedTargets[loser].page.close();
        const retry = await open(shared, projects[loser]);
        const onRetry = await api('canvas_create_text_node', retry.target, {text: 'shared retry ' + retry.target.projectId});
        assert.equal(onRetry.ok, true, onRetry.error);
        const recovered = await disk(retry.page);
        assert.deepEqual(recovered.projects[projects[winner]], durable.projects[projects[winner]]);
        assert.deepEqual(recovered.projects[projects[loser]], onRetry.result.nodes.map(n => n.id));
        evidence.checks.push({case: 'shared-profile distinct projects CAS conflict then fresh-tab retry', winner: projects[winner], rejected: {projectId: projects[loser], error: parallel[loser].error}, durable, recovered});
        evidence.passed = true;
    } catch (error) {evidence.passed = false; evidence.error = error.message; process.exitCode = 1;}
    finally {
        await browser?.close();
        if (agent?.pid) {try {process.kill(-agent.pid, 'SIGTERM');} catch {}}
        fs.rmSync(tmp, {recursive: true, force: true});
        evidence.elapsedMs = Date.now()-start;
        console.log(JSON.stringify(evidence, null, 2));
    }
})();
