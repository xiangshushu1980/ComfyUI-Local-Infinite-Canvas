import bpy,json,math
o=bpy.data.objects["Studio11_Gaussian_5M"];d=o.data
for key in ("position","scale","rotation","radiance:base"):
 attr=d.attributes[key];item=attr.data[0]
 print("ATTR_ITEM",key,"RNA",[(p.identifier,p.type) for p in item.bl_rna.properties if p.identifier!="rna_type"],flush=True)
 for v in ("vector","color","value"):
  try: print("SAMPLE",key,v,[list(attr.data[i].__getattribute__(v)) if hasattr(attr.data[i].__getattribute__(v),"__iter__") else attr.data[i].__getattribute__(v) for i in (0,1,2)],flush=True)
  except Exception as e: print("NOT",key,v,type(e).__name__,flush=True)
print("PLY_EXPORT_NAMES",[(op) for op in dir(bpy.ops.wm) if any(t in op.lower() for t in ("ply","splat","point"))],flush=True)
