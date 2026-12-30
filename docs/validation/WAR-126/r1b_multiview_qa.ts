/** WAR-126 R1b — Studio11 CPU multi-view semantic fusion using UNMODIFIED
 * segment-3gs SplatGrid / liftMask / SegmentationRegistry functions.
 * Read-only frozen WAR-121 data; no model inference, rendering, or GPU.
 * R1b oracle labels are explicit P4 clusters: they only test known-identity fusion,
 * NOT automatic instance association.
 */
import * as pc from "/tmp/war126-segment-3gs/node_modules/playcanvas/build/playcanvas.mjs";
import { SplatGrid } from "/tmp/war126-segment-3gs/src/segmentation/splatIndex.ts";
import { liftMask } from "/tmp/war126-segment-3gs/src/segmentation/lift.ts";
import { SegmentationRegistry } from "/tmp/war126-segment-3gs/src/segmentation/registry.ts";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const WORK="/home/sean/projects/canvas-lab/docs/validation/WAR-126";
const PLY="/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply";
const cameraRows=JSON.parse(readFileSync("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json","utf8")).frames;
const cameraMap=new Map(cameraRows.map((f:any)=>[f.frame,f]));
const manifest=JSON.parse(readFileSync("/tmp/war126-r1b-masks/manifest.json","utf8"));
const W=960,H=540;
const input=readFileSync(PLY);
const headerEnd=input.indexOf(Buffer.from("end_header\n"))+11;
if(headerEnd<11||input.byteLength-headerEnd!==500000*68)throw new Error("PLY structure invalid");
const p=new DataView(input.buffer,input.byteOffset+headerEnd,input.byteLength-headerEnd);
const raw=new Float32Array(500000*3);
for(let i=0;i<500000;i++){
  raw[i*3]=p.getFloat32(i*68,true);
  raw[i*3+1]=p.getFloat32(i*68+4,true);
  raw[i*3+2]=p.getFloat32(i*68+8,true);
}
const entity=new pc.Entity("Studio11_gaussian");
entity.setLocalEulerAngles(-90,0,0); // Blender Z-up -> PlayCanvas Y-up
(entity as any).gsplat={resource:{centers:raw}};
const tGrid=performance.now();
const grid=SplatGrid.fromSplatEntity(entity,0.25);
const gridMs=performance.now()-tGrid;
function mul(A:number[][],B:number[][]){return A.map(row=>B[0].map((_:number,j:number)=>row.reduce((s:number,v:number,k:number)=>s+v*B[k][j],0)));}
const T=[[1,0,0],[0,0,1],[0,-1,0]];
function poseForFrame(frame:number){
  const cam:any=cameraMap.get(frame);
  if(!cam) throw new Error("Missing camera "+frame);
  const [w,x,y,z]=cam.quat;
  const R=[
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  const rot=mul(T,R);
  const c=cam.loc;
  const center=[c[0],c[2],-c[1]];
  const model=new pc.Mat4();const m=model.data;
  for(let row=0;row<3;row++)for(let col=0;col<3;col++)m[col*4+row]=rot[row][col];
  m[12]=center[0];m[13]=center[1];m[14]=center[2];m[15]=1;
  const view=model.clone().invert();
  const fovY=2*Math.atan(Math.tan(cam.fov_x_rad/2)*H/W)*180/Math.PI;
  const proj=new pc.Mat4().setPerspective(fovY,W/H,0.01,100);
  const vp=new pc.Mat4().mul2(proj,view);
  return {viewMatrix:new Float32Array(view.data),projectionMatrix:new Float32Array(proj.data),viewProjMatrix:new Float32Array(vp.data),invViewProjMatrix:new Float32Array(vp.clone().invert().data),fov:fovY,position:center,width:W,height:H};
}
const poses=new Map([1,24,48,71,94,118,141].map(f=>[f,poseForFrame(f)]));
const maskRows=manifest.observations.map((m:any)=>({...m,data:new Uint8Array(readFileSync(m.binaryPath))}));
function xyzBlender(world:number[]){return [world[0],-world[2],world[1]];}
function groupStats(group:string,registry:SegmentationRegistry,observations:any[],ms:number){
  const objs=registry.list();
  return {group,observations:observations.length,uniqueFrames:[...new Set(observations.map(o=>o.frame))],
    objects:objs.map(o=>({label:o.label,splatCount:o.splatIndices.length,candidates:o.candidateIndices.length,
      sourceViews:o.sourceViews,centerBlenderXYZ:xyzBlender(o.centroid),
      aabbPlayCanvas:o.aabb,
      voteAtLeast2:o.voteCounts.filter(v=>v>=2).length})),liftRuntimeMs:+ms.toFixed(3)};
}
function distance(a:number[],b:number[]){return Math.hypot(...a.map((x,i)=>x-b[i]));}
function overlap(a:Uint32Array,b:Uint32Array){
  let i=0,j=0,inter=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){inter++;i++;j++;}
    else if(a[i]<b[j])i++; else j++;
  }
  return {intersection:inter,jaccard:+(inter/(a.length+b.length-inter||1)).toFixed(5),
    minCoverage:+(inter/(Math.min(a.length,b.length)||1)).toFixed(5)};
}
const reports:any[]=[];
const tAll=performance.now();
for(const minScore of [0,0.5]){
 for(const depthBand of [0.35,0.75,1.25,2.5]){
  const t0=performance.now();
  const accepted:any[]=[];
  for(const m of maskRows){
   if(m.score<minScore)continue;
   const mask={label:m.label,score:m.score,width:W,height:H,data:m.data,bbox:m.bbox};
   const t=performance.now();
   const lifted=liftMask({grid},poses.get(m.frame)!,mask,null,{depthBand});
   accepted.push({group:m.group,label:m.label,frame:m.frame,score:m.score,cropped:m.cropped,
     maskPixels:m.maskPixels,lifted:lifted?.indices||new Uint32Array(), liftMs:performance.now()-t});
  }
  // Original upstream: objects with same class labels are MERGED even if not same real instance.
  const original=new SegmentationRegistry(grid.centers);
  const registryAssignments:any[]=[];
  for(const m of accepted)if(m.lifted.length){
    const assignment=original.upsert(m.label,m.lifted,m.score);
    registryAssignments.push({frame:m.frame,sourceGroup:m.group,sourceLabel:m.label,assignedObjectId:assignment.object.id,assignedLabel:assignment.object.label,merged:assignment.merged,crossClass:assignment.object.label!==m.label});
  }
  const originalObjects=original.list().map(o=>({label:o.label,sourceViews:o.sourceViews,membership:o.splatIndices.length,
    centerBlenderXYZ:xyzBlender(o.centroid)}));
  const independent:any[]=[];
  const ids=[...new Set(accepted.map(o=>o.group))];
  const map:Record<string,Uint32Array>={};
  const groupResults:any[]=[];
  for(const id of ids){
    const group=accepted.filter(o=>o.group===id);
    const registry=new SegmentationRegistry(grid.centers);
    const groupStart=performance.now();
    for(const m of group)if(m.lifted.length)registry.upsert(m.label,m.lifted,m.score);
    groupResults.push(groupStats(id,registry,group,performance.now()-groupStart));
    map[id]=registry.list()[0]?.splatIndices||new Uint32Array();
  }
  for(let a=0;a<ids.length;a++)for(let k=a+1;k<ids.length;k++){
   if(ids[a]==='table'||ids[k]==='table')continue;
   independent.push({a:ids[a],b:ids[k],...overlap(map[ids[a]],map[ids[k]])});
  }
  const table=groupResults.find(x=>x.group==='table')?.objects[0];
  const ref=manifest.tableReference.centerXYZ;
  const centerDistance=table?.splatCount ? distance(table.centerBlenderXYZ,ref):null;
  const countedByLabel:any={};
  for(const m of accepted.filter(x=>x.lifted.length)){
   (countedByLabel[m.label]??={groupSet:new Set(),frames:new Set(),observations:0}).groupSet.add(m.group);
   countedByLabel[m.label].frames.add(m.frame);
   countedByLabel[m.label].observations++;
  }
  const labelEvidence=Object.fromEntries(Object.entries(countedByLabel).map(([label,v]:any)=>[label,{groups:[...v.groupSet],distinctFrames:v.frames.size,observations:v.observations}]));
  reports.push({minScore,depthBand,observationsCount:accepted.length,nonEmptyCount:accepted.filter(a=>a.lifted.length>0).length,
   countAllLifted:accepted.reduce((s,a)=>s+a.lifted.length,0),
   totalLiftMs:+accepted.reduce((s,a)=>s+a.liftMs,0).toFixed(3),
   tableDistanceFromR2ProxyM:centerDistance===null?null:+centerDistance.toFixed(5),
   independentGroupResults:groupResults,groupPairOverlaps:independent,
   originalRegistry:{objectCount:originalObjects.length,objects:originalObjects,labelEvidence,assignments:registryAssignments},
   elapsedMs:+(performance.now()-t0).toFixed(3)
  });
 }
}
const leaveOneOut:any[]=[];
for(const group of ['table','P4_Chair_Cluster_01','P4_Chair_Cluster_02']){
 for(const depthBand of [0.75,2.5]){
  const eligible=maskRows.filter((m:any)=>m.group===group && m.score>=0.5);
  for(const held of eligible){
   const reg=new SegmentationRegistry(grid.centers);
   for(const m of eligible){
    if(m===held)continue;
    const mask={label:m.label,score:m.score,width:W,height:H,data:m.data,bbox:m.bbox};
    const chosen=liftMask({grid},poses.get(m.frame)!,mask,null,{depthBand});
    if(chosen)reg.upsert(m.label,chosen.indices,m.score);
   }
   const ob=reg.list()[0];
   leaveOneOut.push({group,depthBand,heldFrame:held.frame,sourceFrames:eligible.filter(x=>x!==held).map(x=>x.frame),
       kept:ob?.splatIndices.length??0,centroidBlenderXYZ:ob?xyzBlender(ob.centroid):null,
       distanceFromR2TableReferenceM:ob && group==='table'?distance(xyzBlender(ob.centroid),manifest.tableReference.centerXYZ):null});
  }
 }
}
const result={
 id:"WAR-126",stage:"R1b",mode:"CPU reusing prior labeled masks, no inference",
 upstreamSha:"d5b6e67d7610473d532f4a866fe4009806732e43",playcanvas:"2.19.0",
 environment:{node:process.version,gridPoints:grid.count,gridCellSize:grid.cellSizeValue,gridCells:grid.stats.cells,gridBuildMs:+gridMs.toFixed(3)},
 inputs:{ply:PLY,sha256:"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba",cameraViews:[1,24,48,71,94,118,141],
  observationCount:manifest.observations.length,precomputedIdentity:"WAR-121 P4 provided; not automatically discovered by upstream",tableReference:manifest.tableReference},
 reports,leaveOneOut,totalRuntimeMs:+(performance.now()-tAll).toFixed(2),
 caveats:["Class-label registry merges different chair instances regardless of spatial disjointness",
 "Identity-separated test uses WAR-121 P4 existing candidate associations, not an automatic identity method",
 "R2 tabletop and P4 furniture centers are inferred proxies, not independent 3D ground truth",
 "Subsampled 500k splat positions are not complete object meshes; selection AABB is not a valid collider",
 "Mask occlusion and crop vary by view; source all 28 observations include weak detections unless minScore=.5",
 "No browser rendering, SAM/YOLO inference, GPU, production changes, or Blender modifications"]
};
writeFileSync(WORK+"/r1b-multiview-qa-results.json",JSON.stringify(result,null,2)+"\n");
const compact=reports.map(r=>({
 minScore:r.minScore,depthBand:r.depthBand,tableDistanceFromR2ProxyM:r.tableDistanceFromR2ProxyM,
 table:r.independentGroupResults.find(x=>x.group==='table')?.objects[0]?.splatCount,
 groups:r.independentGroupResults.map(x=>[x.group,x.objects[0]?.splatCount||0,x.objects[0]?.sourceViews||0]),
 originalLabels:r.originalRegistry.objects.map(x=>[x.label,x.sourceViews,x.membership]),
 chairLabelSources:r.originalRegistry.labelEvidence['chair']??null,
 overlaps:r.groupPairOverlaps
}));
console.log(JSON.stringify({elapsedMs:result.totalRuntimeMs,gridMs:result.environment.gridBuildMs,assignmentCrossClass:reports.map(r=>({minScore:r.minScore,depthBand:r.depthBand,cross:r.originalRegistry.assignments.filter(x=>x.crossClass)})),loo:leaveOneOut},null,2));
