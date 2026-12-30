from pathlib import Path
base=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p0-free-camera-20261122")
p=base/"p8-viewport-motion-20261122"
s=(base/"p2-camera-motion-20261122/build_safe_orbit25.py").read_text()
s=s.replace("p5-safe-orbit25-20261122","p8-dolly-viewport-20261122")
s=s.replace("WAR116_P5_Studio11_AutoCamSafeOrbit25_141f.blend","WAR116_P8_Studio11_AutoCamDolly_ViewPlayable_141f.blend")
s=s.replace("studio11_orbit25_141f_camera.json","studio11_dolly_141f_camera.json")
s=s.replace("studio11_orbit25_report.json","studio11_dolly_report.json")
a=s.index("    # 75-degree room orbit:")
b=s.index("    bpy.ops.object.select_all",a)
s=s[:a]+"""    # Level eye-height, editable AutoCam dolly path toward dining area
    for frame,coords in [(1,(4.82,0.10,1.55)),(36,(4.68,0.00,1.55)),(71,(4.54,-0.10,1.55)),(106,(4.40,-0.20,1.55)),(141,(4.26,-0.30,1.55))]:
        loc=Vector(coords)
        src.location=loc
        src.rotation_quaternion=(target-loc).to_track_quat("-Z","Y")
        src.keyframe_insert(data_path="location",frame=frame)
        src.keyframe_insert(data_path="rotation_quaternion",frame=frame)
""" + s[b:]
a=s.index("    angles=[]")
b=s.index("    # Export a complete per-frame",a)
s=s[:a]+"""    path_length=(Vector(baked_samples[0]["loc"])-Vector(baked_samples[-1]["loc"])).length
    assert 0.65<path_length<0.9,path_length
    step("baked_camera",{"name":baked.name,"max_pos_deviation":max_dev,"dolly_move":path_length})
""" + s[b:]
s=s.replace('    REPORT["arc_deg"]=actual_orbit','    REPORT["dolly_move"]=path_length')
s=s.replace('    step("saved",',"""    S.frame_set(1)
    S.render.engine="BLENDER_EEVEE"
    S.eevee.taa_render_samples=16
    S.render.resolution_x=1920
    S.render.resolution_y=1080
    S.render.fps=24
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                area.spaces.active.region_3d.view_perspective="CAMERA"
    bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
    step("saved", """)
(p/"build_p8_dolly.py").write_text(s)
print("P8_PREPARED",len(s))
