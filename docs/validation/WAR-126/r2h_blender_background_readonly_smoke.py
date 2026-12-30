import bpy, json, math
from pathlib import Path
from mathutils import Vector
p=Path(r'C:\Users\xiang\AppData\Local\Temp\war126-r2h-isolated')
q=json.loads((p/'query.json').read_text(encoding='utf-8'))
assert bpy.app.version >= (5,3,0)
assert q['status']=='TENTATIVE_CENTER_DISTANCE_ONLY'
assert q['safeForNavigation'] is False
rows=q['candidates']
anchor=Vector((-1.917696,-0.254563,-0.581277))
for r in rows:
 d=(Vector(r['estimatedCenterXYZ_BU'])-anchor).length
 assert abs(d-r['centerDistance3D_BU'])<0.001,(d,r)
assert bpy.data.filepath == ''  # factory startup, no project loaded
assert bpy.data.objects.get('Cube') is not None  # factory startup default cube, not our change
assert len(bpy.data.objects)==3  # factory default Camera/Light/Cube
print('WAR126_BLENDER_READ_ONLY_PASS',json.dumps({'blenderVersion':bpy.app.version_string,'sceneObjects':len(bpy.data.objects),'queryStatus':q['status'],'count':len(rows),'nearest':rows[0]['candidateId'],'nearestDistance_BU':rows[0]['centerDistance3D_BU'],'createdObjects':0,'defaultStartupObjects':sorted(x.name for x in bpy.data.objects),'savedBlend':False},ensure_ascii=False),flush=True)
