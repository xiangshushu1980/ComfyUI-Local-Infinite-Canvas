"""WAR-96 X1 fallback: image-inferred AABB reference model + deterministic CPU depth.
This is NOT DA3, NOT Blender, NOT photo-metric reconstruction.
Input is manually delimited 2D ROIs+VLM object observation, supplied explicit metric guesses.
"""
import hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
P=json.loads((ROOT/"consistency-scaffold-proposal.json").read_text())
assert P["status"]=="experimental_agent_inferred_not_metric_reconstruction"
COLORS={"room_floor":(155,165,174),"room_wall":(197,203,213),"door":(146,158,142),
        "north_table":(150,121,90),"visitor_chair":(38,48,63),"west_cabinet":(165,149,127),
        "west_shelf":(190,183,164),"documents":(245,241,218),
        "blue_folder":(52,103,184),"key_K":(230,187,54)}
def b(name,c,s,source):
    cx,cy,cz=c; w,d,h=s
    return {"id":name,"box_min":[cx-w/2,cy-d/2,cz],"box_max":[cx+w/2,cy+d/2,cz+h],
            "color":COLORS[name],"provenance":source}
def wall(name,a,z1=2.8):
    x0,x1,y0,y1=a
    return {"id":name,"box_min":[x0,y0,0.],"box_max":[x1,y1,z1],
            "color":COLORS["room_wall"],"provenance":"inferred_room_shell"}
def build(fused):
    q=P["image_guess_proxies"]
    tc=q["table"]["center_xyz_m"].copy()
    if fused:tc[1]=1.60
    tsize=q["table"]["size_xyz_m"]
    objects=[{"id":"room_floor","box_min":[-2.5,-2,-.10],"box_max":[2.5,2,0],
              "color":COLORS["room_floor"],"provenance":"inferred_scale"}]
    objects.append(wall("room_west",[-2.50,-2.42,-2,2]))
    if fused:
        objects.append(wall("room_back_north",[-2.5,2.5,1.94,2.02]))
        objects.extend([wall("room_east_lower",[2.42,2.5,-2,-.93]),
                        wall("room_east_upper",[2.42,2.5,-.03,2]),
                        {"id":"room_east_header","box_min":[2.42,-.93,2.05],
                         "box_max":[2.5,-.03,2.8],"color":COLORS["room_wall"],"provenance":"script"},
                        {"id":"east_door","box_min":[2.40,-.93,0],"box_max":[2.43,-.03,2.05],
                         "color":COLORS["door"],"provenance":"script_constraint"}])
    else:
        objects.extend([wall("room_back_left",[-2.5,1.22,1.94,2.02]),
                        wall("room_back_right",[2.12,2.5,1.94,2.02]),
                        {"id":"room_back_header","box_min":[1.22,1.94,2.05],
                         "box_max":[2.12,2.02,2.8],"color":COLORS["room_wall"],"provenance":"image_inferred"},
                        wall("room_east",[2.42,2.5,-2,2]),
                        {"id":"rear_door","box_min":[1.22,1.91,0],"box_max":[2.12,1.94,2.05],
                         "color":COLORS["door"],"provenance":"image_observed_same_back_wall"}])
    tx,ty,_=tc
    tsize=q["table"]["size_xyz_m"]
    objects.append(b("north_table",[tx,ty,tsize[2]-.08],[tsize[0],tsize[1],.08],
                    "image_size_and_script_y" if fused else "image_size_heuristic"))
    for i,dx in enumerate((-tsize[0]/2+.1,tsize[0]/2-.1)):
        for j,dy in enumerate((-tsize[1]/2+.1,tsize[1]/2-.1)):
            o=b("north_table",[tx+dx,ty+dy,0],[.08,.08,tsize[2]-.08],"image_inferred_legs")
            o["id"]=f"table_leg_{i}_{j}"
            objects.append(o)
    chair=q["chair"]; cc=chair["center_xyz_m"]
    objects.append(b("visitor_chair",[cc[0],cc[1],.43],[.54,.52,.06],"image_inferred"))
    objects.append(b("visitor_chair",[cc[0],cc[1]+.23,.48],[.54,.06,.38],"image_inferred"))
    for name in ("cabinet","shelf"):
        a=q[name]
        objects.append(b("west_cabinet" if name=="cabinet" else "west_shelf",
                         a["center_xyz_m"],a["size_xyz_m"],"image_inferred"))
    for name in ("documents","blue_folder"):
        a=q[name];o=a["offset_local_xyz_m"]
        objects.append(b(name,[tx+o[0],ty+o[1],tsize[2]],a["size_xyz_m"],"image_observed_support"))
    if fused:
        objects.append(b("key_K",[tx+.74,ty+.19,tsize[2]],[.16,.06,.015],"script_only_unseen_in_image"))
    assert any(x["id"]=="key_K" for x in objects)==fused
    return objects
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def save_json(p,x):
    assert not p.exists()
    p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+"\n")
def obj_mesh(path,objects):
    assert not path.exists()
    lines=["# WAR96 image-guided heuristic BOX proxy, NOT photogrammetric model","mtllib reference.mtl"]
    j=1
    for item in objects:
        x0,y0,z0=item["box_min"];x1,y1,z1=item["box_max"]
        lines.extend(["o "+item["id"],"usemtl "+item["color_name"]])
        for x,y,z in [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
                      (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]:
            lines.append(f"v {x:.5f} {y:.5f} {z:.5f}")
        for face in [[1,4,3,2],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]]:
            lines.append("f "+" ".join(str(j+v-1) for v in face))
        j+=8
    path.write_text("\n".join(lines)+"\n")
def vec3(x):return np.asarray(x,np.float32)
def camera(eye,target,W,H,fov_deg=59):
    eye=vec3(eye);target=vec3(target)
    fw=target-eye;fw=fw/np.linalg.norm(fw)
    rt=np.cross(fw,vec3([0,0,1]))
    if np.linalg.norm(rt)<1e-5: rt=vec3([1,0,0])
    rt/=np.linalg.norm(rt)
    up=np.cross(rt,fw)
    tan=math.tan(math.radians(fov_deg)/2)
    xx=((np.arange(W,dtype=np.float32)+.5)/W*2-1)*tan
    yy=(1-(np.arange(H,dtype=np.float32)+.5)/H*2)*tan*(H/W)
    dx,dy=np.meshgrid(xx,yy)
    ray=fw+dx[...,None]*rt+dy[...,None]*up
    ray/=np.linalg.norm(ray,axis=2)[...,None]
    return eye,ray
def cast(objects,cam_name,eye,target,W,H):
    origin,rays=camera(eye,target,W,H)
    nearest=np.full((H,W),np.inf,np.float32)
    RGB=np.full((H,W,3),[224,231,239],np.uint8)
    selected=np.full((H,W),-1,np.int16)
    for idx,o in enumerate(objects):
        if cam_name=="reverse" and o["id"].startswith(("room_back","rear_door")):
            continue # cutaway for inspection, explicitly recorded
        aa=vec3(o["box_min"]);bb=vec3(o["box_max"])
        inv=1/np.where(np.abs(rays)<1e-6,np.where(rays>=0,1e-6,-1e-6),rays)
        t1=(aa-origin)*inv;t2=(bb-origin)*inv
        tmin=np.max(np.minimum(t1,t2),axis=2)
        tmax=np.min(np.maximum(t1,t2),axis=2)
        t=np.where(tmin>0,tmin,tmax)
        ok=(tmax>=np.maximum(tmin,0))&(t>0.01)&(t<nearest)
        nearest[ok]=t[ok]
        RGB[ok]=o["color"]
        selected[ok]=idx
    z=np.where(np.isfinite(nearest),nearest,12.0)
    # fixed camera metric in approximate scene units, stores 16-bit normalized inverse depth.
    depth16=(65535*(1-np.clip(z,0,12)/12)).astype(np.uint16)
    depth8=(255*(1-np.clip(z,0,12)/12)).astype(np.uint8)
    return RGB,depth8,depth16,selected
def main():
    for fused,dirname in [(False,"run2_cpu_image_r2"),(True,"run3_cpu_fused_r2")]:
        out=ROOT/dirname
        assert not out.exists(),f"immutable evidence: {out}"
        out.mkdir()
        objects=build(fused)
        for ob in objects:
            ob["color_name"]="M_"+ob["id"].split("_")[0]
        materials={}
        for ob in objects:
            materials[ob["color_name"]]=ob["color"]
        (out/"reference.mtl").write_text("\n".join(["newmtl "+k+"\nKd "+" ".join(str(round(x/255,5)) for x in col) for k,col in materials.items()])+"\n")
        obj_mesh(out/"reference.obj",objects)
        save_json(out/"reference-layout.json",{"status":"HEURISTIC_IMAGE_GUIDED_REFERENCE_ONLY",
              "image_sha256":P["source_image_sha256"],"script_fused":fused,
              "source":"2D manually delimited image ROI + VLM semantic identities + hand-estimated metric boxes",
              "not":"DA3 output, measured model, direct pixel-to-3D reconstruction, or Blender-built scene",
              "objects":objects})
        views={"front":([0,-5.25,2.75],[0,.65,1]),
               "reverse":([.1,4.8,2.7],[0,.45,.75]),
               "top":([0,0,7.5],[0,0,0]),
               "side":([4.7,-1.0,3.0],[-.1,.55,.9])}
        images=[];W,H=720,450
        for role,(eye,look) in views.items():
            rgb,dep,dep16,selected=cast(objects,role,eye,look,W,H)
            img=out/(role+"-rgb.png");d=out/(role+"-depth.png")
            d16=out/(role+"-depth16.png")
            Image.fromarray(rgb).save(img)
            Image.fromarray(dep).save(d)
            Image.fromarray(dep16).save(d16)
            images.append({"view":role,"rgb_sha256":sha(img),"depth8_sha256":sha(d),
                           "depth16_sha256":sha(d16),"hit_pixel_fraction":round(float((selected>=0).mean()),4),
                           "camera_eye":eye,"camera_target":look})
        sheet=Image.new("RGB",(W*4,(H+26)*2),(245,246,248))
        draw=ImageDraw.Draw(sheet)
        for i,role in enumerate(views):
            for j,typ in enumerate(("rgb","depth")):
                p=out/(role+"-"+typ+".png")
                draw.text((i*W+9,j*(H+26)+7),f"{dirname} - {role} - {typ}",fill=(32,36,44))
                sheet.paste(Image.open(p).convert("RGB"),(i*W,j*(H+26)+26))
        sheet.save(out/"contact-sheet.png")
        report={"status":"CPU_HEURISTIC_PROXY_RENDERED","variant":dirname,"fused_script":fused,
                "source_image_sha256":P["source_image_sha256"],
                "model_sha256":sha(out/"reference.obj"),"contact_sheet_sha256":sha(out/"contact-sheet.png"),
                "images":images,"max_depth_units":12,
                "depth_not_metric_from_photo":True,"source_of_render":"deterministic NumPy AABB ray caster",
                "blender_verified":False,"reference_glb_verified":False,
                "limitations":["Not DA3 model","All hidden surfaces are inferred boxes","Not a Blender native Z pass",
                               "Image-to-world scale/coordinates estimated by Agent; cannot claim ground truth",
                               "Reverse view is back-wall cutaway diagnostic, not the actual wall occlusion"]}
        save_json(out/"report.json",report)
        print(dirname,"OBJECTS",len(objects),"CONTACT",sha(out/"contact-sheet.png"))
if __name__=="__main__":main()
