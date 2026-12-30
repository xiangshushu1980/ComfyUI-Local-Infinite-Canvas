from pathlib import Path
from collections import deque
import json, math, hashlib, time
import numpy as np
from PIL import Image,ImageDraw,ImageFont

ROOT=Path('/home/sean/projects/canvas-lab')
DOC=ROOT/'docs/validation/WAR-121/R3e-cpu-3d-reference-20261201'
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201')
SRC=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3-cpu-occupancy-20261130')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
R3B=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130')

RES=0.15
NX,NY,NZ=112,64,84
NBX,NBY,NBZ=28,16,21
GRID_MIN=np.array([-9.6,-4.2,-6.0],float) # PlayCanvas XYZ
GRID_MAX=np.array([ 7.2, 5.4, 6.6],float)
BLOCK=0.6
RAW=OUT/'studio11_r3e_cpu.raw.u8'
raw=np.fromfile(RAW,dtype=np.uint8)
assert raw.size==NX*NY*NZ
occ=raw.reshape((NZ,NY,NX)).astype(bool)
assert int(occ.sum())==16327

def dilate_axis(a,r,axis):
    if r<=0:return a.copy()
    pads=[(0,0)]*3; pads[axis]=(r,r)
    p=np.pad(a.astype(np.uint8),pads,constant_values=0)
    cs=np.cumsum(p,axis=axis,dtype=np.int32)
    zshape=list(cs.shape);zshape[axis]=1
    cs0=np.concatenate([np.zeros(zshape,dtype=np.int32),cs],axis=axis)
    hi=[slice(None)]*3;lo=[slice(None)]*3
    hi[axis]=slice(2*r+1,None);lo[axis]=slice(None,-(2*r+1))
    return (cs0[tuple(hi)]-cs0[tuple(lo)])>0

def box_dilate(a,rx,ry,rz):
    # Dense equivalent of gpuDilate3's separable X/Z/Y passes.
    a=dilate_axis(a,rx,2)
    a=dilate_axis(a,ry,1)
    a=dilate_axis(a,rz,0)
    return a

def block_types(a):
    b=a.reshape(NBZ,4,NBY,4,NBX,4).transpose(0,2,4,1,3,5)
    anyv=b.any(axis=(3,4,5))
    allv=b.all(axis=(3,4,5))
    return anyv,allv,anyv&~allv

def filter_and_fill_blocks(a):
    anyv,allv,mixed=block_types(a)
    pad=np.pad(a,1,constant_values=False)
    xp=pad[1:-1,1:-1,2:];xm=pad[1:-1,1:-1,:-2]
    yp=pad[1:-1,2:,1:-1];ym=pad[1:-1,:-2,1:-1]
    zp=pad[2:,1:-1,1:-1];zm=pad[:-2,1:-1,1:-1]
    any6=xp|xm|yp|ym|zp|zm
    all6=xp&xm&yp&ym&zp&zm
    candidate=(a&any6)|(~a&all6)
    mixed_vox=np.repeat(np.repeat(np.repeat(mixed,4,axis=0),4,axis=1),4,axis=2)
    out=np.where(mixed_vox,candidate,a)
    return out,{"mixed_blocks":int(mixed.sum()),"solid_blocks":int(allv.sum()),
                "empty_blocks":int((~anyv).sum()),"removed_voxels":int((a&~out).sum()),
                "filled_voxels":int((~a&out).sum()),"occupied_voxels_after":int(out.sum())}

def flood_boundary(blocked):
    # 6-connected boundary flood, equivalent connectivity to twoLevelBFS.
    bz=blocked.ravel()
    vis=np.zeros(bz.size,dtype=np.bool_)
    q=np.empty(bz.size,dtype=np.int32)
    head=tail=0
    def add(i):
        nonlocal tail
        if not bz[i] and not vis[i]:
            vis[i]=True;q[tail]=i;tail+=1
    plane=NX*NY
    for z in range(NZ):
        base=z*plane
        for y in range(NY):
            add(base+y*NX);add(base+y*NX+NX-1)
        for x in range(NX):
            add(base+x);add(base+(NY-1)*NX+x)
    for y in range(NY):
        base=y*NX
        for x in range(NX):
            add(base+x);add((NZ-1)*plane+base+x)
    while head<tail:
        i=int(q[head]);head+=1
        z=i//plane;rem=i-z*plane;y=rem//NX;x=rem-y*NX
        if x>0:add(i-1)
        if x<NX-1:add(i+1)
        if y>0:add(i-NX)
        if y<NY-1:add(i+NX)
        if z>0:add(i-plane)
        if z<NZ-1:add(i+plane)
    return vis.reshape((NZ,NY,NX)),tail

def flood_from_seed(free,seed_idx):
    nz,ny,nx=free.shape
    ix,iy,iz=seed_idx
    out=np.zeros_like(free,dtype=bool)
    if not (0<=ix<nx and 0<=iy<ny and 0<=iz<nz) or not free[iz,iy,ix]:
        return out,0
    q=np.empty(nx*ny*nz,dtype=np.int32)
    head=tail=0
    start=ix+nx*(iy+ny*iz)
    out[iz,iy,ix]=True;q[tail]=start;tail+=1
    plane=nx*ny
    while head<tail:
        i=int(q[head]);head+=1
        z=i//plane;rem=i-z*plane;y=rem//nx;x=rem-y*nx
        if x>0 and free[z,y,x-1] and not out[z,y,x-1]:
            out[z,y,x-1]=1;q[tail]=i-1;tail+=1
        if x<nx-1 and free[z,y,x+1] and not out[z,y,x+1]:
            out[z,y,x+1]=1;q[tail]=i+1;tail+=1
        if y>0 and free[z,y-1,x] and not out[z,y-1,x]:
            out[z,y-1,x]=1;q[tail]=i-nx;tail+=1
        if y<ny-1 and free[z,y+1,x] and not out[z,y+1,x]:
            out[z,y+1,x]=1;q[tail]=i+nx;tail+=1
        if z>0 and free[z-1,y,x] and not out[z-1,y,x]:
            out[z-1,y,x]=1;q[tail]=i-plane;tail+=1
        if z<nz-1 and free[z+1,y,x] and not out[z+1,y,x]:
            out[z+1,y,x]=1;q[tail]=i+plane;tail+=1
    return out,tail

def seed_index(seed,bounds_min):
    return tuple(int(math.floor((float(seed[i])-bounds_min[i])/RES)) for i in range(3))

def crop_to_non_solid(a,bounds_min,margin=1):
    anyv,allv,_=block_types(a)
    coords=np.argwhere(~allv)
    if len(coords)==0:return a[:0,:0,:0],bounds_min.copy(),bounds_min.copy(),None
    lo=coords.min(axis=0);hi=coords.max(axis=0)+1
    lo=np.maximum(0,lo-margin);hi=np.minimum(np.array([NBZ,NBY,NBX]),hi+margin)
    z0,y0,x0=lo;z1,y1,x1=hi
    newmin=bounds_min+np.array([x0,y0,z0])*BLOCK
    newmax=bounds_min+np.array([x1,y1,z1])*BLOCK
    return a[z0*4:z1*4,y0*4:y1*4,x0*4:x1*4].copy(),newmin,newmax,(lo.tolist(),hi.tolist())

def crop_nav_and_invert(nav,bounds_min,margin=1):
    nz,ny,nx=nav.shape
    nbz,nby,nbx=nz//4,ny//4,nx//4
    b=nav.reshape(nbz,4,nby,4,nbx,4).transpose(0,2,4,1,3,5)
    anyv=b.any(axis=(3,4,5))
    coords=np.argwhere(anyv)
    if len(coords)==0:return None,None,None,None
    lo=coords.min(axis=0);hi=coords.max(axis=0)+1
    lo=np.maximum(0,lo-margin);hi=np.minimum(np.array([nbz,nby,nbx]),hi+margin)
    z0,y0,x0=lo;z1,y1,x1=hi
    newmin=bounds_min+np.array([x0,y0,z0])*BLOCK
    newmax=bounds_min+np.array([x1,y1,z1])*BLOCK
    sub=nav[z0*4:z1*4,y0*4:y1*4,x0*4:x1*4]
    return ~sub,newmin,newmax,(lo.tolist(),hi.tolist())

def nearest_free(blocked,seed_idx,maxr):
    ix0,iy0,iz0=seed_idx
    for r in range(1,maxr+1):
        for dz in range(-r,r+1):
            for dy in range(-r,r+1):
                for dx in range(-r,r+1):
                    if abs(dx)!=r and abs(dy)!=r and abs(dz)!=r:continue
                    x,y,z=ix0+dx,iy0+dy,iz0+dz
                    if 0<=x<NX and 0<=y<NY and 0<=z<NZ and not blocked[z,y,x]:
                        return (x,y,z),r
    return None,None

def run_fill_and_carve(radius,seed,label):
    started=time.time()
    half=math.ceil(radius/RES)
    dilated=box_dilate(filtered,half,half,half)
    exterior,ext_count=flood_boundary(dilated)
    si=seed_index(seed,GRID_MIN)
    x,y,z=si
    inside=0<=x<NX and 0<=y<NY and 0<=z<NZ
    seed_outside=bool(inside and exterior[z,y,x])
    if not inside:
        fill_applied=False
        filled=filtered.copy()
        fill_bounds_min=GRID_MIN.copy();fill_bounds_max=GRID_MAX.copy()
        fill_crop=None
        newly_filled_voxels=0;combined_voxels=int(filtered.sum())
        reason='seed_outside_grid_skip'
    elif seed_outside:
        fill_applied=False
        filled=filtered.copy()
        fill_bounds_min=GRID_MIN.copy();fill_bounds_max=GRID_MAX.copy()
        fill_crop=None
        newly_filled_voxels=0;combined_voxels=int(filtered.sum())
        reason='seed_reachable_from_outside_skip'
    else:
        dil_vis=box_dilate(exterior,half,half,half)
        combined=filtered|dil_vis
        newly_filled_voxels=int((combined&~filtered).sum())
        combined_voxels=int(combined.sum())
        filled,fill_bounds_min,fill_bounds_max,fill_crop=crop_to_non_solid(combined,GRID_MIN,1)
        fill_applied=True;reason='interior_seed_fill_exterior'
    # The cropped fill grid may be smaller; carve it in a local dense array.
    fnx,fny,fnz=filled.shape[2],filled.shape[1],filled.shape[0]
    bounds_min=fill_bounds_min.copy()
    rx=math.ceil(0.28/RES); ry=math.ceil(1.70/(2*RES)); rz=rx
    blocked=box_dilate(filled,rx,ry,rz)
    cseed=seed_index(seed,bounds_min)
    sx,sy,sz=cseed
    if not (0<=sx<fnx and 0<=sy<fny and 0<=sz<fnz):
        carve_status='seed_outside_cropped_grid_skip'
        snap=None;shell=None;visited=np.zeros_like(blocked,dtype=bool);reachable_count=0
        nav=None;final_grid=None;final_min=None;final_max=None;final_crop=None
    else:
        if blocked[sz,sy,sx]:
            maxr=max(rx,ry)*2
            # nearest_free uses full grid dimensions; local dimensions are passed by adapting search.
            snap=None;shell=None
            for r in range(1,maxr+1):
                found=False
                for dz in range(-r,r+1):
                    for dy in range(-r,r+1):
                        for dx in range(-r,r+1):
                            if abs(dx)!=r and abs(dy)!=r and abs(dz)!=r:continue
                            x,y,z=sx+dx,sy+dy,sz+dz
                            if 0<=x<fnx and 0<=y<fny and 0<=z<fnz and not blocked[z,y,x]:
                                snap=(x,y,z);shell=r;found=True;break
                        if found:break
                    if found:break
                if found:break
            if snap is None:
                carve_status='seed_blocked_no_nearest_free_skip'
                visited=np.zeros_like(blocked,dtype=bool);reachable_count=0
                nav=None;final_grid=None;final_min=None;final_max=None;final_crop=None
            else:
                carve_status='seed_snapped_then_carved'
                visited,reachable_count=flood_from_seed(~blocked,snap)
                nav=box_dilate(visited,rx,ry,rz)
                final_grid,final_min,final_max,final_crop=crop_nav_and_invert(nav,bounds_min,1)
        else:
            snap=(sx,sy,sz);shell=0
            carve_status='seed_free_carved'
            visited,reachable_count=flood_from_seed(~blocked,snap)
            nav=box_dilate(visited,rx,ry,rz)
            final_grid,final_min,final_max,final_crop=crop_nav_and_invert(nav,bounds_min,1)
    # route samples and door cross-section
    route_ok=None;route_count=None;route_total=None;route_source_z_mode=None
    route_fill_count=route_clearance_count=0
    door_total=door_free=door_reachable=0
    door_fill_total=door_fill_free=0
    if visited.size:
        route=np.asarray(json.load(open(P3/'p3_blender_report_follow.json'))['actorPaths'],float)
        if route[:,2].max()-route[:,2].min()<0.25 and np.median(route[:,2])<0.4:
            route_center_z=route[:,2]+0.85
            route_source_z_mode='actorPath_z_plus_0.85m_capsule_center'
        else:
            route_center_z=route[:,2]
            route_source_z_mode='actorPath_z_used_as_center'
        route_pc=np.column_stack((-route[:,0],route_center_z,route[:,1]))
        route_flags=[]
        for px,py,pz in route_pc:
            ix,iy,iz=seed_index((px,py,pz),bounds_min)
            inside=0<=ix<fnx and 0<=iy<fny and 0<=iz<fnz
            route_flags.append(bool(inside and visited[iz,iy,ix]))
            if inside and not filled[iz,iy,ix]:route_fill_count+=1
            if inside and not blocked[iz,iy,ix]:route_clearance_count+=1
        route_count=sum(route_flags);route_total=len(route_flags);route_ok=route_count/route_total
        routes=json.load(open(P3/'p3_cpu_routes_v2.json'))
        door=routes['wallFromAutoGeometry']
        dx=-float(door['xWallM'])
        y0=float(door['yMinM']);y1=float(door['yMaxM'])
        # PC y is vertical source z; PC z is source y across the opening.
        for source_z in np.arange(0.075,1.70,RES):
            for source_y in np.arange(y0+RES/2,y1,RES):
                ix,iy,iz=seed_index((dx,source_z,source_y),bounds_min)
                if 0<=ix<fnx and 0<=iy<fny and 0<=iz<fnz:
                    door_total+=1
                    if not filled[iz,iy,ix]:door_fill_free+=1
                    if not blocked[iz,iy,ix]:door_free+=1
                    if visited[iz,iy,ix]:door_reachable+=1
                    door_fill_total+=1
    metrics={
      "label":label,"external_fill_radius_m":radius,"half_extent_voxels":half,
      "seed_pc_xyz":list(map(float,seed)),"seed_index_full_grid_xyz":list(si),
      "seed_inside_full_grid":inside,"seed_reachable_from_outside_after_initial_dilation":seed_outside,
      "external_boundary_reachable_voxels":int(ext_count),"fill_applied":fill_applied,
      "fill_decision":reason,"newly_filled_voxels_before_crop":newly_filled_voxels,
      "combined_occupied_voxels_before_crop":combined_voxels,
      "filled_grid_voxels":int(filled.sum()),
      "fill_grid_bounds_pc":{"min":fill_bounds_min.tolist(),"max":fill_bounds_max.tolist()},
      "fill_crop_blocks":fill_crop,
      "carve_kernel":{"horizontal_radius_m":0.28,"horizontal_half_extent_voxels":rx,
        "vertical_height_m":1.70,"vertical_half_extent_voxels":ry},
      "carve_status":carve_status,"seed_blocked_after_clearance_before_snap":bool(
        0<=sx<fnx and 0<=sy<fny and 0<=sz<fnz and blocked[sz,sy,sx]),
      "seed_snap_local_xyz":list(snap) if snap else None,
      "seed_snap_pc_xyz":[float(bounds_min[0]+(snap[0]+0.5)*RES),
        float(bounds_min[1]+(snap[1]+0.5)*RES),float(bounds_min[2]+(snap[2]+0.5)*RES)] if snap else None,
      "seed_snap_shell_voxels":shell,"reachable_free_voxels":int(reachable_count),
      "door_cross_section_after_fill":{"sample_cells":door_fill_total,"free_after_fill":door_fill_free},
      "door_cross_section_after_clearance":{"sample_cells":door_total,"free_after_clearance":door_free,
        "reachable_from_seed":door_reachable},
      "p3_route":{"sample_points":route_total,"free_after_fill":route_fill_count,
        "free_after_clearance":route_clearance_count,"reachable_points":route_count,
        "reachable_fraction":route_ok,"z_handling":route_source_z_mode},
      "final_output_grid_bounds_pc":{"min":final_min.tolist(),"max":final_max.tolist()} if final_min is not None else None,
      "final_crop_blocks":final_crop,
      "final_output_occupied_voxels":int(final_grid.sum()) if final_grid is not None else None,
      "elapsed_seconds":round(time.time()-started,3)
    }
    return metrics,{"exterior":exterior,"filled":filled,"blocked":blocked,"visited":visited,
                    "nav":nav,"final_grid":final_grid,"final_min":final_min,"final_max":final_max}

t0=time.time()
filtered,cleanup=filter_and_fill_blocks(occ)
filtered.tofile(OUT/'studio11_r3e_cpu.filtered.u8')
print('cleanup',cleanup,'raw_occupied',int(occ.sum()),'filtered_sha256',hashlib.sha256((OUT/'studio11_r3e_cpu.filtered.u8').read_bytes()).hexdigest())

# Compare a 3D CPU projection with R3a's independent 2D footprint map.
# Convert PC voxel axes to source PLY/Blender XYZ axes.
occ_src=filtered.transpose(1,0,2)[:,:,::-1]  # [source z, source y, source x]
src_min=np.array([-7.2,-6.0,-4.2])
src_z=src_min[2]+(np.arange(occ_src.shape[0])+0.5)*RES
band=(src_z>=0.05)&(src_z<=1.70)
cpu_proj=occ_src[band].any(axis=0)  # [source y, source x]
pgm=np.array(Image.open(SRC/'t05_r015.pgm'),dtype=np.uint8)
pgm_occ=(pgm[::-1,:]==0)
yaml=(SRC/'t05_r015.yaml').read_text().splitlines()
origin=json.loads(next(x for x in yaml if x.startswith('origin:')).split(':',1)[1].strip())
map_res=float(next(x for x in yaml if x.startswith('resolution:')).split(':',1)[1])
ox,oy=origin[:2]
cpu_on_pgm=np.zeros_like(pgm_occ,dtype=bool)
for j in range(pgm.shape[0]):
    wy=oy+(j+0.5)*map_res
    sy=int(math.floor((wy-src_min[1])/RES))
    if not 0<=sy<cpu_proj.shape[0]:continue
    for i in range(pgm.shape[1]):
        wx=ox+(i+0.5)*map_res
        sx=int(math.floor((wx-src_min[0])/RES))
        if 0<=sx<cpu_proj.shape[1]:cpu_on_pgm[j,i]=cpu_proj[sy,sx]
tp=int((cpu_on_pgm&pgm_occ).sum());fp=int((cpu_on_pgm&~pgm_occ).sum());fn=int((~cpu_on_pgm&pgm_occ).sum())
projection_metrics={"cpu_projected_occupied":int(cpu_on_pgm.sum()),"r3a_occupied":int(pgm_occ.sum()),
 "true_positive":tp,"false_positive":fp,"false_negative":fn,
 "precision":tp/(tp+fp) if tp+fp else None,"recall":tp/(tp+fn) if tp+fn else None,
 "iou":tp/(tp+fp+fn) if tp+fp+fn else None,
 "note":"Not expected to match exactly: R3a is a ray/footprint occupancy map; CPU reference is 3D Gaussian-to-voxel extinction occupancy projected over height."}
# create projection comparison image
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
font=ImageFont.truetype(fontpath,15) if Path(fontpath).exists() else ImageFont.load_default()
small=ImageFont.truetype(fontpath,11) if Path(fontpath).exists() else ImageFont.load_default()
h,w=pgm.shape
panel=[]
for mask,title in [(pgm_occ,'R3a 2D splat-navmap'),(cpu_on_pgm,'CPU 3D voxel projection'),(cpu_on_pgm&pgm_occ,'Overlap'),(cpu_on_pgm&~pgm_occ,'CPU-only'),(~cpu_on_pgm&pgm_occ,'R3a-only')]:
    arr=np.where(mask,20,245).astype(np.uint8)
    im=Image.fromarray(arr,'L').resize((w*5,h*5),Image.Resampling.NEAREST).convert('RGB')
    d=ImageDraw.Draw(im);d.rectangle((0,0,w*5,24),fill=(255,255,255));d.text((4,4),title,font=small,fill=(0,0,0))
    panel.append(im)
gap=12
canvas=Image.new('RGB',(w*5*2+gap*3,(h*5+gap)*3+gap),(225,225,225))
for i,im in enumerate(panel):
    canvas.paste(im,(gap+(i%2)*(w*5+gap),gap+(i//2)*(h*5+gap)))
canvas.save(OUT/'r3e-cpu3d-vs-r3a-projection.png',optimize=True)

# Run actual R3b settings and corrected seed candidates.
actual_seed=(0.1,0.85,0.6)
intended_seed=(-0.1,0.85,-0.6)
runs=[]
for radius,seed,label in [
 (1.60,actual_seed,'R3b_actual_seed_actual_radius'),
 (1.60,intended_seed,'R3b_radius_corrected_P3_seed'),
 (0.15,intended_seed,'candidate_0.15m_corrected_seed'),
 (0.30,intended_seed,'candidate_0.30m_corrected_seed'),
 (0.45,intended_seed,'candidate_0.45m_corrected_seed'),
 (0.60,intended_seed,'candidate_0.60m_corrected_seed')
]:
    m,arrs=run_fill_and_carve(radius,seed,label)
    runs.append(m)
    if label=='R3b_actual_seed_actual_radius' and arrs['final_grid'] is not None:
        arrs['final_grid'].astype(np.uint8).tofile(OUT/'cpu_actual_r3b_final.u8')
        (OUT/'cpu_actual_r3b_final.meta.json').write_text(json.dumps({
          'shape_zyx':list(arrs['final_grid'].shape),
          'bounds_min_pc':arrs['final_min'].tolist(),
          'bounds_max_pc':arrs['final_max'].tolist()},indent=2)+'\n')
    print('run',label,'fill',m['fill_applied'],m['fill_decision'],'newFill',m['newly_filled_voxels_before_crop'],
          'doorFill',m['door_cross_section_after_fill'],'doorAfterCarve',m['door_cross_section_after_clearance'],
          'route',m['p3_route'],'snap',m['seed_snap_pc_xyz'],
          'final_bounds',m['final_output_grid_bounds_pc'])

metrics={
 "status":"R3E_CPU_3D_REFERENCE_AND_NAV_ANALYSIS_COMPLETE",
 "model_scope":"CPU implementation of v3.12.0 Gaussian-to-voxel WGSL formula and 3D fill/carve connectivity; not bit-identical to GPU because candidate ordering and floating-point accumulation differ.",
 "splat_transform_version":"3.12.0 / 5d5be2b1733b807a2a30a213cc677ce82a4c41ce",
 "source_ply_sha256":"397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba",
 "cpu_raw_occupancy_sha256":hashlib.sha256(RAW.read_bytes()).hexdigest(),
 "cpu_filtered_occupancy_sha256":hashlib.sha256((OUT/'studio11_r3e_cpu.filtered.u8').read_bytes()).hexdigest(),
 "voxelization":{"gaussians":500000,"resolution_m":RES,"grid_bounds_pc":{"min":GRID_MIN.tolist(),"max":GRID_MAX.tolist()},
  "dimensions_xyz":[NX,NY,NZ],"blocks_xyz":[NBX,NBY,NBZ],"total_voxels":NX*NY*NZ,
  "candidate_block_gaussian_pairs":704210,"raw_occupied_voxels":int(occ.sum()),
  "filtered_occupied_voxels":int(filtered.sum()),"block_cleanup":cleanup,
  "scene_bounds_max_delta_from_R3b_metadata_m":4.76837158e-7},
 "projection_comparison":projection_metrics,
 "coordinate_mapping":{"source_to_PC":"(-x_source,z_source,y_source)",
  "PC_to_source":"(-x_PC,z_PC,y_PC)",
  "actual_R3b_seed_pc":list(actual_seed),
  "actual_R3b_seed_source":list((-actual_seed[0],actual_seed[2],actual_seed[1])),
  "correct_P3_seed_pc":list(intended_seed),
  "correct_P3_seed_source":[0.1,-0.6,0.85]},
 "runs":runs,
 "reference_r3b_output_grid_bounds_pc":{"min":[-3.0,-0.6,-1.8],"max":[1.2,3.6,1.2]},
 "elapsed_seconds_total":round(time.time()-t0,3),
 "limitations":[
  "CPU voxelizer uses the exact Gaussian extinction formula and 3-sigma AABB, but its candidate Gaussian order differs from the GPU BVH order; voxels near opacity cutoff may differ.",
  "The 3D grid is rebuilt from the original 500k PLY because the original transient GPU occupancy grid was not persisted.",
  "The R3a 2D footprint map is an independent projection algorithm; projection overlap is a sanity check, not a GPU parity test.",
  "Door sampling uses the P3 automatic door plane and a 1.70m vertical human-clearance band; semantic truth for other openings is still unknown."
 ]
}
(DOC/'r3e-cpu-3d-analysis.json').write_text(json.dumps(metrics,indent=2)+'\n')
(DOC/'output-sha256.txt').write_text(
 hashlib.sha256((OUT/'studio11_r3e_cpu.raw.u8').read_bytes()).hexdigest()+'  studio11_r3e_cpu.raw.u8\n'+
 hashlib.sha256((OUT/'studio11_r3e_cpu.filtered.u8').read_bytes()).hexdigest()+'  studio11_r3e_cpu.filtered.u8\n'+
 hashlib.sha256((OUT/'r3e-cpu3d-vs-r3a-projection.png').read_bytes()).hexdigest()+'  r3e-cpu3d-vs-r3a-projection.png\n')
print('FINAL_METRICS',json.dumps(metrics,indent=2))
