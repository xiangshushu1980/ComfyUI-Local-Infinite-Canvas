// Prepare a separate, reproducible runtime; never modify the HTTP DevKit or auth data.
// Overlay the authenticated WS operation and optional HTTP cache-affinity header on the validated DevKit build.
import {cp,mkdir,readFile,writeFile,rename,rm,lstat,realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {homedir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const here=dirname(fileURLToPath(import.meta.url));
const source=resolve(process.argv[2]??join(homedir(),'.local/share/canvas-lab/siwc'));
const target=resolve(process.argv[3]??join(homedir(),'.local/share/canvas-lab/siwc-ws-v2'));
if(source===target||target.startsWith(source+'/')||source.startsWith(target+'/'))throw Error('Use a separate runtime root');
const base=join(source,'devkit');
const index=await readFile(join(base,'packages/local/dist/index.js'),'utf8');
const digest=createHash('sha256').update(index).digest('hex');
if(digest!=='54a5ab343866849a80e9f7d2ff5d83fa02f9153e12dcfe832824cafeb58adecc')throw Error('Unvalidated DevKit build; keep HTTP runtime and review overlay');
const raw=await readFile(join(base,'packages/local/dist/raw-responses.js'),'utf8');
const rawDigest=createHash('sha256').update(raw).digest('hex');
if(rawDigest!=='5e6b8ab777b71588d506793a9917dc5775b9b4d913359918f5e752f10a3004e2')throw Error('Unvalidated DevKit raw Responses build');
const rawAnchor='headers: { accept: "text/event-stream" }';
if(raw.split(rawAnchor).length!==2)throw Error('DevKit HTTP affinity overlay anchor changed');
const sdkPackage=JSON.parse(await readFile(join(base,'node_modules/openai/package.json'),'utf8'));
if(sdkPackage.version!=='7.21.0')throw Error('Unvalidated OpenAI SDK version');
const require=createRequire(join(here,'../../packages/server/package.json'));
const wsRoot=dirname(await realpath(require.resolve('ws/package.json')));
if(JSON.parse(await readFile(join(wsRoot,'package.json'),'utf8')).version!=='8.23.0')throw Error('Unvalidated ws dependency');
try{await lstat(target);throw Error('Destination already exists; choose a fresh staging path')}catch(e){if(e.code!=='ENOENT')throw e}
const stage=target+'.stage-'+process.pid;
await mkdir(stage,{recursive:false,mode:0o700});
try{
 const devkit=join(stage,'devkit'),dist=join(devkit,'packages/local/dist');
 await mkdir(join(devkit,'packages/local'),{recursive:true});
 await cp(join(base,'packages/local/dist'),dist,{recursive:true});
 await cp(join(base,'packages/local/package.json'),join(devkit,'packages/local/package.json'));
 await cp(join(base,'node_modules'),join(devkit,'node_modules'),{recursive:true,verbatimSymlinks:true});
 await cp(wsRoot,join(devkit,'node_modules/ws'),{recursive:true});
 for(const name of ['ws-context.js','ws-transport.js'])await cp(join(here,'ws',name),join(dist,name));
 const anchor='    return {\n        async signIn(options = {}) {',cancel='const cancelRequests = () => {';
 for(const a of [anchor,cancel])if(index.split(a).length!==2)throw Error('DevKit overlay anchors changed');
 const patched='import {createWsTransport} from "./ws-transport.js";\n'+index.replace(cancel,cancel+' wsTransport.closeAll();').replace(anchor,`    const wsTransport=createWsTransport({log:event=>console.log("SIWC_TRANSPORT "+JSON.stringify(event))});
    return {
        async streamWsResponse(options) {
            return authenticated((token, signal)=>wsTransport.run(token,{...options,signal}),options.signal);
        },
        closeWsResponses(){ wsTransport.closeAll(); },
        async signIn(options = {}) {`);
 await writeFile(join(dist,'index.js'),patched);
 await writeFile(join(dist,'raw-responses.js'),raw.replace(rawAnchor,'headers: { accept: "text/event-stream", ...(options.affinity ? {"session-id":options.affinity}: {}) }'));
 await writeFile(join(stage,'manifest.json'),JSON.stringify({baseIndexSha256:digest,baseRawSha256:rawDigest,openai:sdkPackage.version,ws:'8.23.0',transport:'siwc-ws-v2'},null,2)+'\n');
 await rename(stage,target);
 console.log('Prepared separate SIWC runtime: '+target);
}catch(e){await rm(stage,{recursive:true,force:true});throw e}
