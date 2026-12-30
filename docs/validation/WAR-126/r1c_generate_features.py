#!/usr/bin/env python3
"""Rebuild R1c's frozen-upstream CPU feature harness from R1b kernel.
The only R1c runtime manifest is BLIND. No P4 cluster key is read."""
from pathlib import Path
p=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
src=(p/'r1b_multiview_fusion.ts').read_text()
assert src.count('const reports:any[]=[];')==1
a=src.split('const reports:any[]=[];')[0]
assert a.count('/tmp/war126-r1b-masks/manifest.json')==1
a=a.replace('/tmp/war126-r1b-masks/manifest.json', '/home/sean/projects/canvas-lab/docs/validation/WAR-126/r1c-observations-blind.json')
a=a.replace('import { readFileSync, writeFileSync } from "node:fs";','import { readFileSync, writeFileSync, mkdirSync } from "node:fs";')
a=a.replace('import { liftMask }', 'import { pixelToWorldRay } from "/tmp/war126-segment-3gs/src/segmentation/capture.ts";\nimport { liftMask }')
# No evaluation-reference and no group ID are allowed in feature harness.
assert 'evaluation-reference' not in a
suffix=r'''
const base="/tmp/war126-r1c-lifts";
mkdirSync(base,{recursive:true});
function quantile(a:number[],q:number):number{
 if(a.length===0)return NaN;
 a.sort((x,y)=>x-y);
 const f=(a.length-1)*q;
 const k=Math.floor(f);return a[k]+(a[Math.min(k+1,a.length-1)]-a[k])*(f-k);
}
const t0=performance.now();
const rows:any[]=[];
const bands=[0.35,0.75,1.25,2.5];
for(const o of maskRows){
 if(o.score<0.5)continue;
 const pose=poses.get(o.frame)!;
 const mask={label:o.label,score:o.score,width:W,height:H,data:o.data,bbox:o.bbox};
 const footPixel=[(o.bbox[0]+o.bbox[2])/2,o.bbox[3]-1];
 const ray=pixelToWorldRay(pose,footPixel[0],footPixel[1]);
 const d=ray.dir[1]===0?null:(0-ray.origin[1])/ray.dir[1];
 const foot = d!==null && d>0 && d<50?[ray.origin[0]+d*ray.dir[0],-(ray.origin[2]+d*ray.dir[2])]:null;
 const perBand:any={};
 for(const band of bands){
   const ts=performance.now();
   const lift=liftMask({grid},pose,mask,null,{depthBand:band});
   const indices=lift?.indices??new Uint32Array();
   const path=base+"/"+o.observationId+"-band"+band.toFixed(2)+".bin";
   writeFileSync(path,Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
   const xs:number[]=[],ys:number[]=[],zs:number[]=[];
   for(const idx of indices){
     xs.push(grid.centers[idx*3]); // PlayCanvas X=Blender X
     ys.push(-grid.centers[idx*3+2]); // Blender Y=-PC Z
     zs.push(grid.centers[idx*3+1]); // Blender Z=PC Y
   }
   perBand[band.toFixed(2)]={selected:indices.length,indicesPath:path,
    centroidBlenderXYZ:lift?xyzBlender(lift.centroid):null,
    medXYZ:[quantile(xs,0.5),quantile(ys,0.5),quantile(zs,0.5)],
    quantile10XYZ:[quantile(xs,0.1),quantile(ys,0.1),quantile(zs,0.1)],
    quantile90XYZ:[quantile(xs,0.9),quantile(ys,0.9),quantile(zs,0.9)],
    ms:+(performance.now()-ts).toFixed(3)};
 }
 rows.push({
   observationId:o.observationId,label:o.label,frame:o.frame,score:o.score,
   bbox:o.bbox,edgeCropped:o.edgeCropped,maskPixels:o.maskPixels,
   footXY:foot,perBand
 });
}
const report={
 stage:"R1c",dataLeakageGuard:"blind observations only; no P4 candidate group",
 plySha256:"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba",
 upstream:"d5b6e67d7610473d532f4a866fe4009806732e43",
 gridMs:+gridMs.toFixed(3),gridSize:grid.count,elapsedMs:+(performance.now()-t0).toFixed(3),rows,
 gpuUsed:false,modelUsed:false,sourceEdited:false
};
writeFileSync(WORK+"/r1c-features.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({rows:rows.length,elapsedMs:report.elapsedMs,
 details:rows.map(x=>({id:x.observationId,score:x.score,foot:x.footXY,
  d075:x.perBand["0.75"].selected,median:x.perBand["0.75"].medXYZ,center:x.perBand["0.75"].centroidBlenderXYZ}))},null,2));
'''
# Original r1b script's variable WORK exists, but this header segment only has WORK.
assert 'const WORK=' in a
assert 'r1c-observations-blind' in a
(p/'r1c_features.ts').write_text(a+suffix)
Path('/tmp/war126-r1c-lifts').mkdir(exist_ok=True)
print('HARNESS',len((a+suffix).splitlines()),'lines')
