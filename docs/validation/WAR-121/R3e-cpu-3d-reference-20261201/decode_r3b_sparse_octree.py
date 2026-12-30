#!/usr/bin/env python3
"""Decode the R3b v1.1 sparse voxel octree to a dense 4x4x4-leaf grid."""
from pathlib import Path
import json, numpy as np, hashlib
R3B=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3b-splat-transform-20261130')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201')
meta=json.loads((R3B/'Studio11_500k_R3b.voxel.json').read_text())
words=np.fromfile(R3B/'Studio11_500k_R3b.voxel.bin',dtype='<u4')
node_count=int(meta['nodeCount']); leaf_count=int(meta['leafDataCount'])
nodes=words[:node_count]; leaves=words[node_count:node_count+leaf_count]
nx,ny,nz=[int(round((meta['gridBounds']['max'][i]-meta['gridBounds']['min'][i])/meta['voxelResolution'])) for i in range(3)]
nbx,nby,nbz=nx//4,ny//4,nz//4
grid=np.zeros((nz,ny,nx),dtype=np.uint8)
SOLID=0xff000000
def fill_blocks(bx,by,bz,span):
    for z in range(bz,min(bz+span,nbz)):
        for y in range(by,min(by+span,nby)):
            for x in range(bx,min(bx+span,nbx)):
                grid[z*4:z*4+4,y*4:y*4+4,x*4:x*4+4]=1
def visit(index,depth,bx,by,bz):
    word=int(nodes[index])
    if word==SOLID:
        fill_blocks(bx,by,bz,1<<depth)
        return
    if depth==0:
        leaf_index=word
        lo=int(leaves[leaf_index*2]);hi=int(leaves[leaf_index*2+1])
        for bit in range(64):
            value=(lo if bit<32 else hi)
            if (value>>(bit%32))&1:
                lx=bit&3;ly=(bit>>2)&3;lz=(bit>>4)&3
                if bx*4+lx<nx and by*4+ly<ny and bz*4+lz<nz:
                    grid[bz*4+lz,by*4+ly,bx*4+lx]=1
        return
    child_mask=(word>>24)&0xff
    base_offset=word&0xffffff
    child_span=1<<(depth-1)
    for octant in range(8):
        if child_mask&(1<<octant):
            rank=(child_mask&((1<<octant)-1)).bit_count()
            visit(base_offset+rank,depth-1,
                  bx+(octant&1)*child_span,
                  by+((octant>>1)&1)*child_span,
                  bz+((octant>>2)&1)*child_span)
visit(0,int(meta['treeDepth']),0,0,0)
path=OUT/'actual_r3b_decoded_grid.u8'
grid.tofile(path)
summary={'shape_zyx':list(grid.shape),'occupied_voxels':int(grid.sum()),
 'total_voxels':int(grid.size),'nonempty_blocks':int(grid.reshape(nbz,4,nby,4,nbx,4).any(axis=(1,3,5)).sum()),
 'decoded_sha256':hashlib.sha256(grid.tobytes()).hexdigest(),
 'source_voxel_bin_sha256':hashlib.sha256((R3B/'Studio11_500k_R3b.voxel.bin').read_bytes()).hexdigest()}
(OUT/'actual_r3b_decoded_grid.meta.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
