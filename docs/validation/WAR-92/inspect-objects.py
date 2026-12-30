import bpy,sys
from pathlib import Path
from mathutils import Vector as V
p=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.open_mainfile(filepath=str(p))
bpy.context.scene.frame_set(40)
for o in sorted(bpy.data.objects,key=lambda x:x.name):
 if o.type not in ('MESH','EMPTY','CAMERA'):continue
 if o.type=='MESH' and o.name.startswith(('LIN_','ZHOU_','KEY_','BLUE_','PAPER_','STACK_','TABLE_','DESK_')):
  v=[o.matrix_world@V(x) for x in o.bound_box]
  z=(min(t.z for t in v),max(t.z for t in v))
  x=(min(t.x for t in v),max(t.x for t in v))
  y=(min(t.y for t in v),max(t.y for t in v))
  print('M',o.name,'center',*(round(float(t),3) for t in o.matrix_world.translation),'bboxx',tuple(round(t,3) for t in x),'bboxy',tuple(round(t,3) for t in y),'bboxz',tuple(round(t,3) for t in z),'parent',o.parent.name if o.parent else 'None')
 elif o.type=='MESH':
  print('OTHER',o.name,'parent',o.parent.name if o.parent else 'None')
 elif o.type=='EMPTY' and (o.name.startswith('ZHOU') or o.name.startswith('LIN')):
  print('EMPTY',o.name,'parent',o.parent.name if o.parent else 'None')
