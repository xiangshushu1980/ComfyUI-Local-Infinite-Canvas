#!/usr/bin/env node
/** R1a: load the frozen Studio11 500k PLY through the real PlayCanvas PLY parser,
 * intercepting 'load:data' before any WebGL/graphics-device construction.
 * No server, no GPU, no mutation of source. */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const checkout = resolve(process.env.SEGMENT3GS_CHECKOUT ?? '/tmp/war126-segment-3gs');
const ply = resolve(process.env.WAR126_PLY ?? '/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply');
const out = resolve(process.env.WAR126_RESULT ?? '/home/sean/projects/canvas-lab/docs/validation/WAR-126/r1a-playcanvas-ply-parse.json');
const { PlyParser } = await import(pathToFileURL(resolve(checkout, 'node_modules/playcanvas/build/playcanvas/src/framework/parsers/ply.js')).href);
const bytes = readFileSync(ply);
const sha256 = createHash('sha256').update(bytes).digest('hex');
const headers = new Headers({ 'content-length': String(bytes.byteLength) });
const response = new Response(new Uint8Array(bytes), {headers});
const START=performance.now();
let data=null;
let callbackError=null;
const marker='WAR126_STOP_BEFORE_GRAPHICS_DEVICE';
const asset={
 file:{contents:response},
 data:{reorder:false},
 fire:(event,payload)=>{
  if (event === 'load:data') {
    data=payload;
    throw new Error(marker);
  }
 }
};
await new PlyParser({scene:{gsplatCentersEnabled:true}},0).load(
 {load:ply},
 (err)=>{callbackError=err?String(err):null;},
 asset
);
if (!data) throw new Error('PlayCanvas parser emitted no load:data: '+callbackError);
if (!callbackError?.includes(marker)) throw new Error('Parser did not exit at graphics guard: '+callbackError);
const required=['x','y','z','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3'];
const fields=Object.fromEntries(required.map(k=>[k,data.getProp(k)?.length ?? 0]));
const centers=data.getCenters();
const count=data.numSplats;
const probes=[0,Math.floor(count/2),count-1];
const sample=probes.map(i=>({i,x:centers[i*3],y:centers[i*3+1],z:centers[i*3+2]}));
let bad=0; let bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
for(let i=0;i<count;i++){
 const x=centers[i*3],y=centers[i*3+1],z=centers[i*3+2];
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)){bad++;continue;}
 bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.min(bounds[2],z);
 bounds[3]=Math.max(bounds[3],x);bounds[4]=Math.max(bounds[4],y);bounds[5]=Math.max(bounds[5],z);
}
const report={
 step:'R1a', checker:'real PlayCanvas PlyParser.load intercepted before GSplatResource GPU creation',
 upstream:'https://github.com/risenW/segment-3gs',
 originalPly:ply, byteLength:bytes.byteLength,sha256,
 numSplats:count, fieldLengths:fields, allRequiredFieldsPresent:Object.values(fields).every(n=>n===count),
 centersFloatCount:centers.length, nonFiniteCenters:bad, boundsXYZ:bounds, examples:sample,
 runtimeMs:+(performance.now()-START).toFixed(2),
 renderVerified:false, scene3gsLoadedInBrowser:false, segmentationVerified:false, gpuUsed:false,
 note:'This validates PlayCanvas parser acceptance of frozen PLY, not actual render or semantic 3D segmentation.'
};
writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(count!==500000||!report.allRequiredFieldsPresent||bad!==0)process.exitCode=2;
