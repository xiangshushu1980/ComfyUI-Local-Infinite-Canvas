import json, math, struct, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
R3B=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3c-cpu-visual-audit-20261130')
DOC=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3c-cpu-visual-audit-20261130')

summary=json.loads((SRC/'summary.json').read_text())
yaml=(SRC/'t05_r015.yaml').read_text().splitlines()
origin_line=next(x for x in yaml if x.startswith('origin:'))
origin=json.loads(origin_line.split(':',1)[1].strip().replace(' ',''))
res=float(next(x for x in yaml if x.startswith('resolution:')).split(':',1)[1])
pgm=Image.open(SRC/'t05_r015.pgm')
W,H=pgm.size
occ=Image.open(SRC/'t05_r015.png').convert('RGB')
assert occ.width % W == 0 and occ.height % H == 0
xmin,ymin=origin[0],origin[1]
xmax=xmin+W*res; ymax=ymin+H*res

p3=json.loads((P3/'p3_blender_report_follow.json').read_text())
routes=json.loads((P3/'p3_cpu_routes_v2.json').read_text())
table=routes['tableFromAutoYOLO']
door=routes['wallFromAutoGeometry']
actor=np.array(p3['actorPaths'],dtype=float)[:,:2]
camera=np.array(p3['cameraPaths'],dtype=float)[:,:2]
corners=np.array(table['cornerXYZ'],dtype=float)[:,:2]
xwall=float(door['xWallM']); ylo=float(door['yMinM']); yhi=float(door['yMaxM'])
door_width=float(door['widthM'])

meta=json.loads((R3B/'Studio11_500k_R3b.voxel.json').read_text())
gb=meta['gridBounds']
# Inverse of --rotate=-90,0,0 (PlayCanvas Y-up -> Blender Z-up): (x,y,z)=(x',-z',y')
crop=(gb['min'][0],-gb['max'][2],gb['max'][0],-gb['min'][2])
cx0,cy0,cx1,cy1=crop

voxel=float(meta['voxelResolution'])
fill=1.6
half_vox=math.ceil(fill/voxel)
dilate_m=half_vox*voxel
left_wall_ymax=ylo+dilate_m
right_wall_ymin=yhi-dilate_m
overlap_y=(right_wall_ymin,left_wall_ymax)
wall_thickness=0.15
dilated_x=(xwall-wall_thickness/2-dilate_m,xwall+wall_thickness/2+dilate_m)
residual_gap=max(0.0,door_width-2*dilate_m)

inside=(actor[:,0]>=cx0)&(actor[:,0]<=cx1)&(actor[:,1]>=cy0)&(actor[:,1]<=cy1)
door_cross=[x for x in p3['person']['doorCrossingFrames']]
# P3's final person path samples include frame 1..169; determine when the path first enters crop.
first_inside=int(np.where(inside)[0][0]+1) if inside.any() else None
last_outside=int(np.where(~inside)[0][-1]+1) if (~inside).any() else None

# Parse GLB binary and project the collision surface back to Blender Z-up.
b=(R3B/'Studio11_500k_R3b.collision.glb').read_bytes()
magic,version,total=struct.unpack_from('<4sII',b,0)
assert magic==b'glTF' and total==len(b)
pos=12; doc=None; blob=None
while pos<len(b):
 n,t=struct.unpack_from('<I4s',b,pos); pos+=8
 c=b[pos:pos+n]; pos+=n
 if t==b'JSON': doc=json.loads(c.decode('utf-8').rstrip(' \x00'))
 elif t==b'BIN\x00': blob=c
assert doc and blob is not None
node=doc['nodes'][0]
assert node.get('mesh')==0 and not any(k in node for k in ('matrix','translation','rotation','scale'))
prim=doc['meshes'][0]['primitives'][0]
pa=doc['accessors'][prim['attributes']['POSITION']]
pv=doc['bufferViews'][pa['bufferView']]
off=pv.get('byteOffset',0)+pa.get('byteOffset',0)
stride=pv.get('byteStride',12)
pc=[]
for i in range(pa['count']):
 pc.append(struct.unpack_from('<3f',blob,off+i*stride))
pc=np.array(pc,dtype=float)
# inverse rotation: Blender X=x', Y=-z', Z=y'
verts=np.column_stack((pc[:,0],-pc[:,2],pc[:,1]))
ia=doc['accessors'][prim['indices']]
iv=doc['bufferViews'][ia['bufferView']]
ioff=iv.get('byteOffset',0)+ia.get('byteOffset',0)
istride=4
indices=np.array([struct.unpack_from('<I',blob,ioff+i*istride)[0] for i in range(ia['count'])],dtype=np.int64).reshape(-1,3)
tri_xy=verts[indices][:,:,:2]

font_path='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font=ImageFont.truetype(font_path,18) if Path(font_path).exists() else ImageFont.load_default()
small=ImageFont.truetype(font_path,14) if Path(font_path).exists() else ImageFont.load_default()
title=ImageFont.truetype(font_path,22) if Path(font_path).exists() else ImageFont.load_default()

def xypt(x,y,ox,oy,scale,top):
 return (int(round((x-ox)*scale)), int(round(top-(y-oy)*scale)))

def make_panel(base, title_text, draw_mesh=False):
 panel=base.copy().convert('RGBA')
 overlay=Image.new('RGBA',panel.size,(0,0,0,0)); d=ImageDraw.Draw(overlay)
 scale=panel.width/(xmax-xmin)
 top=panel.height # y origin bottom
 # approximate dilated wall overlap region after fill exterior: wall fragments overlap through the opening.
 p1=xypt(dilated_x[0],overlap_y[0],xmin,ymin,scale,top)
 p2=xypt(dilated_x[1],overlap_y[1],xmin,ymin,scale,top)
 d.rectangle((p1[0],p2[1],p2[0],p1[1]),fill=(230,45,45,75),outline=(230,45,45,220),width=2)
 # output voxel crop
 c1=xypt(cx0,cy0,xmin,ymin,scale,top); c2=xypt(cx1,cy1,xmin,ymin,scale,top)
 d.rectangle((c1[0],c2[1],c2[0],c1[1]),outline=(150,70,220,255),width=4)
 # table footprint
 pts=[xypt(x,y,xmin,ymin,scale,top) for x,y in corners]
 d.polygon(pts,fill=(180,50,45,65),outline=(220,45,45,255),width=3)
 # wall segments and doorway
 a=xypt(xwall,-3.0,xmin,ymin,scale,top); b1=xypt(xwall,ylo,xmin,ymin,scale,top)
 c=xypt(xwall,yhi,xmin,ymin,scale,top); e=xypt(xwall,0.6,xmin,ymin,scale,top)
 d.line([a,b1],fill=(255,145,20,255),width=4)
 d.line([c,e],fill=(255,145,20,255),width=4)
 dg1=xypt(xwall,ylo,xmin,ymin,scale,top); dg2=xypt(xwall,yhi,xmin,ymin,scale,top)
 d.line([dg1,dg2],fill=(20,180,220,255),width=4)
 # P3 final actor route
 rpts=[xypt(x,y,xmin,ymin,scale,top) for x,y in actor]
 d.line(rpts,fill=(0,180,90,255),width=4)
 for idx,col in [(0,(0,100,255,255)),(len(rpts)-1,(0,180,90,255))]:
  x,y=rpts[idx]; d.ellipse((x-6,y-6,x+6,y+6),fill=col,outline=(255,255,255,255),width=2)
 # current seed
 sx,sy=xypt(0.1,-0.6,xmin,ymin,scale,top)
 d.ellipse((sx-5,sy-5,sx+5,sy+5),fill=(255,215,0,255),outline=(0,0,0,255),width=1)
 panel=Image.alpha_composite(panel,overlay).convert('RGB')
 # Header/footer
 canvas=Image.new('RGB',(panel.width,panel.height+74),(245,245,245))
 canvas.paste(panel,(0,54))
 dr=ImageDraw.Draw(canvas)
 dr.text((10,10),title_text,font=title,fill=(20,20,20))
 dr.text((10,panel.height+58),'Green route | cyan door | red table | purple crop | red band = fill dilation',font=small,fill=(20,20,20))
 if draw_mesh:
  # draw projected GLB triangle edges in Blender XY, over occupancy base
  mesh_layer=Image.new('RGBA',canvas.size,(0,0,0,0)); md=ImageDraw.Draw(mesh_layer)
  for tri in tri_xy:
   q=[xypt(float(v[0]),float(v[1]),xmin,ymin,scale,top) for v in tri]
   md.line(q+[q[0]],fill=(20,40,180,155),width=2)
  canvas=Image.alpha_composite(canvas.convert('RGBA'),mesh_layer).convert('RGB')
 return canvas

left=make_panel(occ,'R3c-1 · Gaussian occupancy + final P3 route',False)
right=make_panel(occ,'R3c-2 · GLB top-down projection (Blender Z-up)',True)
combined=Image.new('RGB',(left.width+right.width+20,max(left.height,right.height)),(230,230,230))
combined.paste(left,(0,0)); combined.paste(right,(left.width+20,0))
out=OUT/'r3c-gaussian-occupancy-p3-route-glb-overlay.png'
combined.save(out,optimize=True)

# Additional exact geometry metrics and source hashes.
def sha(path):
 h=hashlib.sha256()
 with open(path,'rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''): h.update(block)
 return h.hexdigest()

metrics={
 "status":"R3C_CPU_VISUAL_AUDIT_COMPLETE",
 "coordinate_frame":"Blender world Z-up, BU; source not independently calibrated to metres",
 "occupancy_map":{"resolution":res,"origin":[xmin,ymin],"size_px":[W,H],"bounds":[xmin,ymin,xmax,ymax]},
 "p3_final_actor":{"frames":len(actor),"start_xy":actor[0].tolist(),"end_xy":actor[-1].tolist(),"route_points_inside_r3b_crop":int(inside.sum()),"route_points_total":len(actor),"first_frame_inside_crop":first_inside,"last_frame_outside_crop":last_outside,"door_crossing_frames":[x['frame'] for x in door_cross]},
 "doorway":{"wall_x":xwall,"y_min":ylo,"y_max":yhi,"width":door_width,"fill_radius_requested":fill,"voxel_resolution":voxel,"dilation_half_extent_voxels":half_vox,"effective_dilation_radius":dilate_m,"remaining_opening_after_two_sided_dilation":residual_gap,"dilated_wall_x_band":list(dilated_x),"dilated_wall_y_overlap":list(overlap_y),"left_expanded_wall_edge":dilated_x[0]},
 "table":{"center_xy":table['centerXYZ'][:2],"dimensions_xy":table['dimsXY'],"yaw_deg":table['yawPcaDeg'],"corners_xy":corners.tolist()},
 "r3b_crop_blender_xy":[cx0,cy0,cx1,cy1],
 "crop_vs_door":{"door_x_outside_crop":xwall>cx1,"crop_max_x":cx1,"door_plane_x":xwall,"difference_m":xwall-cx1,"predicted_left_edge_of_dilated_wall":dilated_x[0],"crop_max_minus_predicted_edge_m":cx1-dilated_x[0]},
 "glb_projection":{"vertices":len(verts),"triangles":len(indices),"xy_bounds":[float(verts[:,0].min()),float(verts[:,1].min()),float(verts[:,0].max()),float(verts[:,1].max())]},
 "evidence":{"source_ply_sha256":"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba","r3b_glb_sha256":sha(R3B/'Studio11_500k_R3b.collision.glb'),"r3a_pgm_sha256":sha(SRC/'t05_r015.pgm'),"overlay_sha256":sha(out)},
 "conclusion":"The 1.6m external-fill dilation becomes 11 voxels = 1.65m. It expands the two wall ends into the 1.45m doorway from both sides, leaving 0m opening. The dilated wall plane begins around x=0.949m, close to R3b crop max x=1.2m after voxel/block alignment. This explains why the seed-side room was retained while the P3 doorway and living-side actor route were excluded. Table center lies outside crop as an obstacle; its north edge is near the crop min-y boundary. This is a strong source-code + geometry explanation, not a second GPU validation."
}
(OUT/'r3c-audit-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
(DOC/'r3c-audit-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
print(json.dumps(metrics,indent=2))
print('OVERLAY',out)
