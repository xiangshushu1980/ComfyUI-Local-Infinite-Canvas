"""WAR-96 isolated CPU-only proposal -> existing Eric 3D relation compiler.
Procedural proxy records are NOT approved asset-library meshes/ready manifests.
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/"run1"
sys.path.insert(0,"/home/sean/projects/3d")
from production.layout import compile_layout, validate_compiled_spec

def write(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    if path.exists(): raise FileExistsError(f"Immutable first-run evidence exists: {path}")
    path.write_text(json.dumps(obj,indent=2,ensure_ascii=False,sort_keys=True)+"\n",encoding="utf-8")

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def anchor(point,normal):
    return {"point":point,"normal":normal}

def rel(i,req,relations):
    return {"id":i,"requirement":req,"scale":1.0,"relations":relations}

def pos(rid,offset):
    return {"id":rid,"type":"relative_to","frame":"world","anchor":"origin","anchor_id":"room_center","offset":offset}

def ground(rid):
    return {"id":rid,"type":"support_on","supporter":"ground","child_anchor":"bottom","anchor_tolerance":0.002,"tolerance":0.003,"penetration_tolerance":0.0}

def supported(rid,anchor_id):
    return {"id":rid,"type":"support_on","supporter":"north_table","support_anchor":anchor_id,"child_anchor":"bottom","anchor_tolerance":0.002,"tolerance":0.003}

def main():
    assert not RUN.exists(), "run1 already exists; use new revision, do not overwrite."
    RUN.mkdir(parents=True)
    proposal={
        "kind":"war96_scene_proposal","schema_version":1,"scene_id":"D-missed-key-static",
        "revision":"B0-provisional","status":"agent_proposal_not_script_fact",
        "axes":{"unit":"meter","X":"east","Y":"north","Z":"up","origin":"room_center"},
        "source_constraints":[
            "Single room with north long table, east wall door/opening",
            "Paper stack, blue folder and key K independently on table",
            "No characters, proxies, rigging, camera-based object motion or generated images"
        ],
        "assumptions":{
            "room":{"width_x":5.0,"depth_y":4.0,"height_z":2.8,"wall_thickness":0.12},
            "east_opening":{"id":"east_door","wall":"east","center_y":-0.55,"clear_width":0.9,"clear_height":2.05,"sill_z":0.0,"door_leaf":"not modeled"},
            "north_table":{"id":"north_table","center_xy":[0.0,1.40],"size_xyz":[2.0,0.80,0.75]},
            "corridor":{"polygon_xy":[[0.55,-1.05],[2.3,-1.05],[2.3,0.90],[0.55,0.90],[0.55,-1.05]],"minimum_width":1.0},
            "camera_roles":{"main":"south-to-north","reverse":"north-to-south","top":"orthographic"},
            "status":"unverified_adaptation_choices_not_frozen_screenplay_fact"
        },
        "objects":{
            "north_table":{"shape":"top+four_legs","size_m":[2.0,0.8,0.75]},
            "paper_stack":{"shape":"thin_sheets","size_m":[0.34,0.24,0.033]},
            "blue_folder":{"shape":"flat_folder","size_m":[0.42,0.30,0.025]},
            "key_K":{"shape":"ring+shaft+two_teeth","size_m":[0.26,0.10,0.018]}
        },
        "top_support_slots_local_m":{
            "paper_slot":[-0.53,-0.07,0.75],
            "folder_slot":[0.18,-0.11,0.75],
            "key_slot":[0.57,0.12,0.75]
        },
        "review_gate":"User approved route and bounded B0 run, not these numeric assumptions as screenplay facts.",
        "visual_reference":None,"api_or_gpu_usage":False
    }
    write(RUN/"proposal.json",proposal)
    geom={
        "REQ-table":{"shape":"table","size":[2.0,0.8,0.75],"tabletop_t":0.055,"leg_side":0.085},
        "REQ-paper":{"shape":"paper","size":[0.34,0.24,0.033]},
        "REQ-folder":{"shape":"folder","size":[0.42,0.30,0.025]},
        "REQ-key":{"shape":"key","size":[0.26,0.10,0.018]}
    }
    manifest={"schema_version":1,"kind":"asset_manifest","id":"WAR96-procedural-proxy-not-ready","assets":[]}
    profiles={}
    for req,asset in geom.items():
        record_name=f"asset-{req}.json"
        write(RUN/record_name,{"schema_version":1,"kind":"procedural_proxy_geometry","id":req,"data":asset,"measured_asset_card":None})
        source_hash=sha(RUN/record_name)
        name=f"profile-{req}.json"
        anchors={"bottom":anchor([0,0,0],[0,0,-1])}
        if req=="REQ-table":
            anchors.update({n:anchor(pt,[0,0,1]) for n,pt in proposal["top_support_slots_local_m"].items()})
        profile={"schema_version":1,"kind":"geometry_profile","id":f"WAR96-{req}","asset_record_sha256":source_hash,
                 "coordinate_frame":"asset_local_m","unit":"meter","anchors":anchors,
                 "scope":"analytic-procedural-proxy-only_not_measured-prepared-asset"}
        write(RUN/name,profile)
        profiles[req]={"path":name,"sha256":sha(RUN/name),"asset_sha256":source_hash}
        manifest["assets"].append({"requirement":req,"record":{"path":record_name,"sha256":source_hash}})
    write(RUN/"manifest.json",manifest)
    lane=proposal["assumptions"]["corridor"]
    layout={
        "schema_version":1,"kind":"scene_layout","id":"WAR96-relations-B0",
        "scene_spec_id":"WAR96-proxy-scene-B0",
        "manifest":{"path":"manifest.json","sha256":sha(RUN/"manifest.json")},
        "intent":"Single environment and props, north table, east door, key K",
        "acceptance":["Table grounded and keeps entrance lane clear","Three props have distinct support points on tabletop","No people or rig"],
        "profiles":profiles,
        "anchors":{"room_center":{"location":[0,0,0]}},
        "lanes":{"door_to_table":{"type":"continuous_polygon_xy","polygon":lane["polygon_xy"],"minimum_width":lane["minimum_width"]}},
        "instances":[
            rel("north_table","REQ-table",[
                ground("table-ground"),
                pos("table-world",[0,1.4,0]),
                {"id":"table-clearance","type":"clearance_from","lane":"door_to_table"}
            ]),
            rel("paper_stack","REQ-paper",[supported("paper-on-table","paper_slot")]),
            rel("blue_folder","REQ-folder",[supported("folder-on-table","folder_slot")]),
            rel("key_K","REQ-key",[supported("key-on-table","key_slot")])
        ]
    }
    write(RUN/"layout.json",layout)
    template={
        "schema_version":1,"kind":"scene_spec","id":"template","intent":"scoped WAR96","acceptance":["viewable"],
        "instances":[],
        "camera":{"poses":[
            {"frame":1,"location":[0,-1.5,1.8],"target":[0,1.3,0.75],"lens":35},
            {"frame":2,"location":[0,1.85,1.9],"target":[0,0.9,0.7],"lens":35},
            {"frame":3,"location":[0,0,6.0],"target":[0,0,0],"lens":35}
        ]},
        "lights":[{"id":"key","location":[0,-1,3],"target":[0,1,0],"energy":900,"size":3}],
        "frames":[1,2,3],"resolution":[640,400],"samples":4
    }
    write(RUN/"scene-template.json",template)
    m=dict(manifest,_path="manifest.json")
    compiled,trace=compile_layout(layout,m,RUN,template)
    trace["layout_sha256"]=sha(RUN/"layout.json")
    trace["layout_path"]="layout.json"
    compiled["layout_validation"]=trace
    write(RUN/"compiled-scene.json",compiled)
    validate_compiled_spec(compiled,m,RUN)
    print(json.dumps({"result":"COMPILED","compiler":"3d/production/layout.py::compile_layout",
                      "ids":[i["id"] for i in compiled["instances"]],
                      "locations":{i["id"]:i["location"] for i in compiled["instances"]},
                      "layout_sha256":sha(RUN/"layout.json"),
                      "compiled_sha256":sha(RUN/"compiled-scene.json")},ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
