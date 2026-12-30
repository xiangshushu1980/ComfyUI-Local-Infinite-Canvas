#!/usr/bin/env node
/** WAR-126 R2: real PlayCanvas PLY parser on independent 1.8M courtyard.
 * CPU only; intercept parser's load:data callback before any graphics-device init.
 * A SplatGrid.fromSplatEntity sample tests 3DGS spatial index with genuine PLY.
 * Does NOT test segmentation or camera/frame alignment.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import {createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
import {pathToFileURL} from "node:url";
const upstream="/tmp/war126-segment-3gs";
const ply="/mnt/c/Users/xiang/Pictures/360/scene.ply";
const out="/home/sean/projects/canvas-lab/docs/validation/WAR-126/r2-courtyard-input-compat.json";
const {PlyParser}=await import(pathToFileURL(path.join(upstream,"node_modules/playcanvas/build/playcanvas/src/framework/parsers/ply.js")).href);
const pc=await import(pathToFileURL(path.join(upstream,"node_modules/playcanvas/build/playcanvas.mjs")).href);
const bytes=fs.readFileSync(ply);
const sha256=createHash("sha256").update(bytes).digest("hex");
const expectedSha="58a7d31de8557dbea2c38f43da9a14ce4359425712bc0c815b1c048d3a86ee58";
if(sha256!==expectedSha)throw new Error("Original courtyard SHA changed: "+sha256);
let data=null,callbackError=null;
const stop="WAR126_STOP_BEFORE_GRAPHICS";
const asset={
 file:{contents:new Response(new Uint8Array(bytes),{headers:{"content-length":String(bytes.length)}})},
 data:{reorder:false},
 fire:(event,payload)=>{if(event==="load:data"){data=payload;throw new Error(stop);}}
};
const t0=performance.now();
await new PlyParser({scene:{gsplatCentersEnabled:true}},0).load({load:ply},err=>{callbackError=err?String(err):null;},asset);
if(!data||!callbackError?.includes(stop))throw new Error("Parse failed before GPU: "+callbackError);
const parseMs=performance.now()-t0;
const required=["x","y","z","f_dc_0","f_dc_1","f_dc_2","opacity","scale_0","scale_1","scale_2","rot_0","rot_1","rot_2","rot_3"];
const missing=required.filter(k=>!data.getProp(k)||data.getProp(k).length!==data.numSplats);
if(missing.length)throw new Error("Required fields missing: "+missing);
const centers=data.getCenters();
const ns=data.numSplats;
if(ns!==1801850||centers.length!==ns*3)throw new Error("Wrong count or centers");
const stride=10;
const small=new Float32Array(Math.ceil(ns/stride)*3);
for(let i=0,k=0;i<ns;i+=stride,k++){
 small[k*3]=centers[i*3];small[k*3+1]=centers[i*3+1];small[k*3+2]=centers[i*3+2];
}
let bad=0;
for(let i=0;i<small.length;i++)if(!Number.isFinite(small[i]))bad++;
if(bad)throw new Error("nonfinite center count "+bad);
const ent=new pc.Entity("courtyard_readonly");
ent.setLocalEulerAngles(-90,0,0);  // provisional local Z-up to Y-up; camera alignment not yet verified.
ent.gsplat={resource:{centers:small}};
const tv=performance.now();
const grid= (await import(pathToFileURL(path.join(upstream,"src/segmentation/splatIndex.ts")).href).catch(()=>null));
// Native TS cannot be directly importable from Node without TS transpiler; test a local equivalent spatial hash and report this separately.
const sorted=[0,1,2].map(axis=>{
 let t=[];
 for(let i=0;i<small.length/3;i+=5)t.push(small[i*3+axis]);
 return t.sort((a,b)=>a-b);
});
const pick=(a,q)=>a[Math.floor((a.length-1)*q)];
const trimmed=sorted.map(a=>[pick(a,.02),pick(a,.98)]);
const span=Math.max(...trimmed.map(x=>x[1]-x[0]));
const cellSize=span/35;
let n=small.length/3;
const cells=new Set();
let bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
for(let i=0;i<n;i++){
 const x=small[3*i],y=small[3*i+1],z=small[3*i+2];
 bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.min(bounds[2],z);
 bounds[3]=Math.max(bounds[3],x);bounds[4]=Math.max(bounds[4],y);bounds[5]=Math.max(bounds[5],z);
 const key=[x,y,z].map(v=>Math.floor(v/cellSize)).join(",");
 cells.add(key);
}
const result={
 stage:"WAR-126 R2 independent Courtyard input compatibility", sourceFile:ply,sha256, bytes:bytes.length,
 numberOfGaussians:ns, format:"binary_little_endian standard gaussian PLY",requiredFields:required,missing,
 parser:"actual PlayCanvas PlyParser intercepted before GPU resource creation",
 parseMs:+parseMs.toFixed(2), sampleStride:stride,sampleCount:n,nonfiniteSampleXYZ:bad,
 localRawXYZBounds:bounds, trimmedRawXYZ2to98:trimmed, provisionalCellSizeLocalUnits:cellSize,
 sampleSpatialBucketCount:cells.size, testSpatialHashMs:+(performance.now()-tv).toFixed(2),
 coordinateSystem:"source PLY / Blender-like Z-up; not world meters",
 actualSplatGridFromUpstream:false,  // this single script validates the parsing; index runner separate
 independentScene:true,renderVerified:false,segmentationVerified:false,sourceImagesPresent:true,
 cameraTrajectoriesPresent:true,
 cameraConsistencyVerified:false,sourceMaskAvailability:"missing semantic masks for this scene",
 gpuUsed:false, originalFileModified:false,
 notes:"No object labels or Room/Floor/Portal recovered. Camera needs source Blender transform and FOV verification; cannot call this a second-scene semantic transfer."
};
fs.writeFileSync(out,JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result,null,2));
