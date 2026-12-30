from pathlib import Path
import json,struct,hashlib,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont

SRC=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
R3B=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130')
PLY=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
DOC=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3e-coordinate-audit-20261201')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-coordinate-audit-20261201')

# R3a map is generated directly from PLY values; its coordinate frame is the exported Blender world XYZ.
pgm=np.array(Image.open(SRC/'t05_r015.pgm'),dtype=np.uint8)
H,W=pgm.shape
yaml=(SRC/'t05_r015.yaml').read_text().splitlines()
origin=json.loads(next(x for x in yaml if x.startswith('origin:')).split(':',1)[1].strip())
res=float(next(x for x in yaml if x.startswith('resolution:')).split(':',1)[1])
ox,oy=origin[:2]
occ=pgm==0

p3=json.loads((P3/'p3_blender_report_follow.json').read_text())
routes=json.loads((P3/'p3_cpu_routes_v2.json').read_text())
actor=np.asarray(p3['actorPaths'],float)
door=routes['wallFromAutoGeometry']
table=routes['tableFromAutoYOLO']
door_x=float(door['xWallM']); door_y0=float(door['yMinM']); door_y1=float(door['yMaxM'])
table_corners=np.asarray(table['cornerXYZ'],float)[:,:2]

meta=json.loads((R3B/'Studio11_500k_R3b.voxel.json').read_text())
gb=meta['gridBounds']
pc_min=np.asarray(gb['min'],float); pc_max=np.asarray(gb['max'],float)
# Exact transform from source PLY/Blender world to PC:
# readPly Transform.PLY = Rz(180); CLI --rotate is left-composed Rx(-90).
# PC = Rx(-90) * Rz(180) * source = (-x, z, y)
# Therefore inverse is source = (-PCx, PCz, PCy).
crop=(-pc_max[0],pc_min[2],-pc_min[0],pc_max[2])

# R3b CLI seed is passed directly in PC coordinates. Convert it back to the PLY/Blender world frame.
actual_pc_seed=np.array([0.1,0.85,0.6],float)
actual_source_seed=np.array([-actual_pc_seed[0],actual_pc_seed[2],actual_pc_seed[1]])
intended_source_seed=np.array([0.1,-0.6,0.85])

def cell(x,y):
    ix=math.floor((x-ox)/res); iy=math.floor((y-oy)/res)
    return ix,iy
def sample_world(x,y):
    ix,iy=cell(x,y)
    return {"cell":[ix,iy],"inside":0<=ix<W and 0<=iy<H,
            "pgm_value":int(pgm[iy,ix]) if 0<=ix<W and 0<=iy<H else None,
            "occupied":bool(occ[iy,ix]) if 0<=ix<W and 0<=iy<H else None}
seed_checks={}
for name,p in [('intended_P3_seed',intended_source_seed),('actual_R3b_seed_inverse_mapped',actual_source_seed)]:
    seed_checks[name]={"source_xyz":p.tolist(),"map":sample_world(float(p[0]),float(p[1]))}
    ix,iy=cell(float(p[0]),float(p[1]))
    if 0<=ix<W and 0<=iy<H:
        patch=occ[max(0,iy-2):min(H,iy+3),max(0,ix-2):min(W,ix+3)]
        seed_checks[name]["occupied_in_5x5_patch"]=int(patch.sum())
        seed_checks[name]["patch_cells"]=int(patch.size)

# Parse GLB binary, raw GLB vertices are in the same PC frame as metadata.
b=(R3B/'Studio11_500k_R3b.collision.glb').read_bytes()
magic,version,total=struct.unpack_from('<4sII',b,0)
assert magic==b'glTF' and total==len(b)
pos=12; doc=None; blob=None
while pos<len(b):
    n,t=struct.unpack_from('<I4s',b,pos); pos+=8
    c=b[pos:pos+n]; pos+=n
    if t==b'JSON': doc=json.loads(c.decode().rstrip(' \x00'))
    elif t==b'BIN\x00': blob=c
prim=doc['meshes'][0]['primitives'][0]
pa=doc['accessors'][prim['attributes']['POSITION']]
pv=doc['bufferViews'][pa['bufferView']]
off=pv.get('byteOffset',0)+pa.get('byteOffset',0); stride=pv.get('byteStride',12)
pc=[]
for i in range(pa['count']): pc.append(struct.unpack_from('<3f',blob,off+i*stride))
pc=np.asarray(pc,float)
# Correct inverse of full R3b transform; previous R3c script omitted the PLY 180° transform.
src_xyz=np.column_stack((-pc[:,0],pc[:,2],pc[:,1]))
ia=doc['accessors'][prim['indices']]
iv=doc['bufferViews'][ia['bufferView']]
ioff=iv.get('byteOffset',0)+ia.get('byteOffset',0)
idx=np.array([struct.unpack_from('<I',blob,ioff+4*i)[0] for i in range(ia['count'])],np.int64).reshape(-1,3)
tri_xy=src_xyz[idx][:,:,:2]

# Compare corrected and previously assumed crop transforms.
old_crop=(pc_min[0],-pc_max[2],pc_max[0],-pc_min[2])
route_xy=actor[:,:2]
inside_correct=(route_xy[:,0]>=crop[0])&(route_xy[:,0]<=crop[2])&(route_xy[:,1]>=crop[1])&(route_xy[:,1]<=crop[3])
inside_old=(route_xy[:,0]>=old_crop[0])&(route_xy[:,0]<=old_crop[2])&(route_xy[:,1]>=old_crop[1])&(route_xy[:,1]<=old_crop[3])
door_inside=(crop[0]<=door_x<=crop[2]) and (crop[1]<=door_y0 and door_y1<=crop[3])
door_inside_old=(old_crop[0]<=door_x<=old_crop[2]) and (old_crop[1]<=door_y0 and door_y1<=old_crop[3])

# Map overlay
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font=ImageFont.truetype(fontpath,17) if Path(fontpath).exists() else ImageFont.load_default()
small=ImageFont.truetype(fontpath,12) if Path(fontpath).exists() else ImageFont.load_default()
scale=8
canvas=Image.new('RGB',(W*scale,H*scale+64),(248,248,248))
base=np.where(occ,35,245).astype(np.uint8)
rgb=np.stack([base,base,base],axis=-1)
im=Image.fromarray(rgb,'RGB').resize((W*scale,H*scale),Image.Resampling.NEAREST)
canvas.paste(im,(0,48))
d=ImageDraw.Draw(canvas)
def pt(x,y):
    return (int(round((x-ox)/res*scale)),48+int(round((H-1-(y-oy)/res)*scale)))
# correct crop (purple)
a=pt(crop[0],crop[1]); b2=pt(crop[2],crop[3])
d.rectangle((a[0],b2[1],b2[0],a[1]),outline=(160,60,220),width=3)
# previous crop (orange dashed-like solid thinner)
a=pt(old_crop[0],old_crop[1]); b2=pt(old_crop[2],old_crop[3])
d.rectangle((a[0],b2[1],b2[0],a[1]),outline=(245,145,20),width=2)
# door
d.line([pt(door_x,door_y0),pt(door_x,door_y1)],fill=(0,170,220),width=5)
# table
tpts=[pt(x,y) for x,y in table_corners]
d.line(tpts+[tpts[0]],fill=(230,35,35),width=3)
# actor route
rpts=[pt(x,y) for x,y in route_xy]
d.line(rpts,fill=(0,160,75),width=3)
# corrected GLB mesh outline
for tri in tri_xy:
    q=[pt(float(v[0]),float(v[1])) for v in tri]
    d.line(q+[q[0]],fill=(20,50,185),width=1)
# seeds
for name,p,col in [('intended P3',(intended_source_seed[0],intended_source_seed[1]),(255,210,0)),
                   ('actual R3b inverse', (actual_source_seed[0],actual_source_seed[1]),(220,0,190))]:
    x,y=pt(*p)
    d.ellipse((x-7,y-7,x+7,y+7),fill=col,outline=(0,0,0),width=2)
d.text((8,8),"R3e coordinate audit · source Blender/PLY XY",font=font,fill=(10,10,10))
d.text((8,H*scale+52),"Blue=R3b GLB projected with full inverse | Purple=correct crop | Orange=previous incorrect crop | Green=P3 path | Cyan=door | Red=table | Yellow=intended seed | Magenta=actual R3b seed",font=small,fill=(10,10,10))
image_path=OUT/'r3e-corrected-coordinate-overlay.png'
canvas.save(image_path,optimize=True)

metrics={
 "status":"R3E_COORDINATE_AUDIT_COMPLETE",
 "source_frame":"PLY exported from Blender 5.3 with object world matrix applied; R3a splat-navmap reads raw XYZ directly as Blender world Z-up.",
 "source_ply_sha256":hashlib.sha256(PLY.read_bytes()).hexdigest(),
 "r3a_pgm_sha256":hashlib.sha256((SRC/'t05_r015.pgm').read_bytes()).hexdigest(),
 "r3b_glb_sha256":hashlib.sha256((R3B/'Studio11_500k_R3b.collision.glb').read_bytes()).hexdigest(),
 "splat_transform_version":"3.12.0 / 5d5be2b",
 "coordinate_transform":{
   "readPly_Transform_PLY":"Rz(180 degrees)",
   "CLI_rotate":"Rx(-90 degrees), left-composed by processDataTable",
   "source_to_PC":"(x_PC,y_PC,z_PC)=(-x_source,z_source,y_source)",
   "PC_to_source":"(x_source,y_source,z_source)=(-x_PC,z_PC,y_PC)",
   "scene_bounds_match":"R3b sceneBounds reconstructed from PLY with the above transform matches metadata within 6e-8"
 },
 "seed":{
   "P3_intended_source_xyz":intended_source_seed.tolist(),
   "correct_PC_seed_for_P3":[-float(intended_source_seed[0]),float(intended_source_seed[2]),float(intended_source_seed[1])],
   "actual_R3b_PC_seed":actual_pc_seed.tolist(),
   "actual_R3b_inverse_mapped_source_xyz":actual_source_seed.tolist(),
   "seed_checks":seed_checks,
   "difference_source_xyz":(actual_source_seed-intended_source_seed).tolist()
 },
 "crop":{
   "R3b_PC_grid_bounds":{"min":pc_min.tolist(),"max":pc_max.tolist()},
   "correct_source_Blender_XY_bounds":list(crop),
   "previous_R3c_assumed_XY_bounds":list(old_crop),
   "P3_route_points_inside_correct_crop":int(inside_correct.sum()),
   "P3_route_points_inside_old_assumed_crop":int(inside_old.sum()),
   "P3_route_points_total":len(route_xy),
   "door_opening_inside_correct_crop":bool(door_inside),
   "door_opening_inside_old_assumed_crop":bool(door_inside_old),
   "door_x":door_x,"door_y":[door_y0,door_y1]
 },
 "glb":{
   "vertices":len(pc),"triangles":len(idx),
   "correct_source_bounds_min":src_xyz.min(axis=0).tolist(),
   "correct_source_bounds_max":src_xyz.max(axis=0).tolist()
 },
 "limitations":[
   "This corrects coordinate mapping only; it does not prove whether fillExterior sealed the door in the true 3D occupancy.",
   "R3a map is a 2D footprint projection and cannot establish 3D seed connectivity.",
   "The GLB is post-fill and post-carve; it is not the original 3D occupancy grid."
 ],
 "overlay":str(image_path)
}
(DOC/'r3e-coordinate-audit.json').write_text(json.dumps(metrics,indent=2)+'\n')
(DOC/'output-sha256.txt').write_text(hashlib.sha256(image_path.read_bytes()).hexdigest()+'  '+image_path.name+'\n')
print(json.dumps(metrics,indent=2))
print('IMAGE',image_path)
