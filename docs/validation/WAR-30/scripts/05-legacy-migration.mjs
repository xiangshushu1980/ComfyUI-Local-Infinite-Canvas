const sleep=n=>new Promise(r=>setTimeout(r,n));
const base="http://127.0.0.1:9229";const target=await (await fetch(base+"/json/new?http://127.0.0.1:3000/assets",{method:"PUT"})).json();
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.addEventListener("open",a,{once:true});ws.addEventListener("error",b,{once:true})});
let id=0;const p=new Map();ws.addEventListener("message",e=>{const r=JSON.parse(e.data);if(p.has(r.id)){const [a,b]=p.get(r.id);p.delete(r.id);r.error?b(Error(JSON.stringify(r.error))):a(r.result)}});
const cmd=(method,params={})=>new Promise((a,b)=>{const i=++id;p.set(i,[a,b]);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async expression=>{const r=await cmd("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
for(let i=0;i<80;i++){if(await ev("document.body.innerText.includes('Manage flags')"))break;await sleep(150)}
const out=await ev(`(async()=>{const [{localForageStorage},{useAssetStore}]=await Promise.all([import('/src/lib/localforage-storage.ts'),import('/src/stores/use-asset-store.ts')]);await useAssetStore.persist.rehydrate();const now='2026-01-01T00:00:00Z';const old={kind:'text',id:'legacy-1',title:'legacy-asset',coverUrl:'',tags:['OldTag'],flags:['legacy-id'],data:{content:'legacy'},createdAt:now,updatedAt:now};const oldFlag={id:'legacy-id',name:'LegacyFlag',color:'#aabbcc',createdAt:now};await localForageStorage.setItem('infinite-canvas:asset_store',JSON.stringify({state:{assets:[old],flags:[oldFlag]},version:0}));await useAssetStore.persist.rehydrate();const a=useAssetStore.getState().assets[0];return {tags:a.tags,oldFieldPresent:'flags' in a,flags:useAssetStore.getState().flags.map(f=>[f.name,f.color])}})()`);
console.log("LEGACY_MIGRATION",JSON.stringify(out));
if(out.oldFieldPresent||out.tags.join(',')!=='OldTag,LegacyFlag'||!out.flags.some(x=>x[0]==='OldTag')||!out.flags.some(x=>x[0]==='LegacyFlag'&&x[1]==='#aabbcc'))throw Error("legacy migration failed");
console.log("PASS old tags and old ID-based flags migrate to unified tag names, preserving flag color");
await cmd("Page.close").catch(()=>{});ws.close();process.exit(0);
