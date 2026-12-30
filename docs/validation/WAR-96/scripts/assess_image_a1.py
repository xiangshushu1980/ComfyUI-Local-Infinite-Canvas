"""WAR-96 A1: assess independent image-only observations against frozen D constraints.
No image generation, Blender, model call or mutation of historical evidence.
"""
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
A=ROOT/"image-guided-a1"
INPUT=A/"reference-request.json"
OBS=A/"vision-only-observations.json"
IMAGE=A/"execution_01/output-00.png"
RECEIPT=A/"execution_01/receipt.json"
B=ROOT/"run1/proposal.json"
FROZEN=ROOT.parent/"WAR-65/d-assisted-v1-input.md"

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def load(path):
    return json.loads(path.read_text(encoding="utf8"))

def save_new(path,data):
    assert not path.exists(),f"Never overwrite frozen record: {path}"
    path.write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,indent=2)+"\n",encoding="utf8")

def main():
    request,receipt,obs,baseline=map(load,[INPUT,RECEIPT,OBS,B])
    assert receipt.get("status")=="completed"
    assert request["workflow"]=="qwen-image-v1" and request["preset"]=="general"
    assert obs["method"]=="single_image_visual_only"
    assert receipt["outputs"][0]["sha256"]==digest(IMAGE)
    assert request["parameters"]["seed"]==96111802
    assert "长桌靠北墙" in FROZEN.read_text(encoding="utf8")
    assert "门在东墙" in FROZEN.read_text(encoding="utf8")
    assert "银色钥匙" in FROZEN.read_text(encoding="utf8")
    objects={o["id"]:o for o in obs["objects"]}
    matched={
        "room":"visible enclosure; cardinal axes and true extents unknown",
        "north_table":"table visibly near a back wall; north identity not recoverable from pixels",
        "east_door":"one visible door, but blind observer classifies it on SAME wall as table",
        "paper_stack":"white documents visibly supported on table",
        "blue_folder":"flat blue rectangular tabletop object; folder type medium confidence",
        "key_K":"not reliably distinguishable; absent from blind object inventory",
    }
    door=obs["visible_wall_openings"]
    gates={
        "one_room_visual":True,
        "table_visible": "table" in objects,
        "paper_visible":"documents" in objects,
        "blue_folder_like_visible":"blue_folder" in objects,
        "one_door_visible":door["door_count_visible"]==1,
        "door_on_required_east_wall_verified":False,
        "north_wall_identity_verified":False,
        "key_K_visually_identifiable":any(o["category"]=="key" and o["observed"]=="yes" and o["confidence"] in {"high","medium"} for o in obs["objects"]),
        "all_required_spatial_constraints_verified":False
    }
    # No pixel geometry or camera calibration proves azimuth. Even if a wall looks
    # 'right' in the image, that isn't evidence of a door on a world east wall.
    assert door["absolute_cardinal_orientation"]=="image_unknown"
    assert door["door_wall_relative_to_desk"]=="same_visible_wall"
    assert "key_K" not in objects
    # Explicitly don't silently fix the image to match the story.
    candidate={
        "schema_version":1,"kind":"war96_image_guided_scene_proposal",
        "revision":"A1-image-concept-observation-only",
        "scene_id":"D-missed-key-A1",
        "status":"COMPOSITION_ONLY_NOT_APPROVED_FOR_BLENDER",
        "source":{
            "reference_image_path":"image-guided-a1/execution_01/output-00.png",
            "reference_image_sha256":digest(IMAGE),
            "request_path":"image-guided-a1/reference-request.json",
            "request_sha256":digest(INPUT),
            "observations_path":"image-guided-a1/vision-only-observations.json",
            "observations_sha256":digest(OBS),
            "script_space_constraints_path":"docs/validation/WAR-65/d-assisted-v1-input.md",
            "script_space_constraints_sha256":digest(FROZEN),
            "baseline_b_path":"docs/validation/WAR-96/run1/proposal.json",
            "baseline_b_sha256":digest(B),
            "generator":"local Qwen Image 2.1 Turbo INT8 via qwen-image-v1/general",
            "seed":request["parameters"]["seed"],
            "width_px":request["parameters"]["width"],
            "height_px":request["parameters"]["height"]
        },
        "axes":{"unit":"m","cardinal_basis":"unknown_from_reference",
                "do_not_bind_screen_right_to_east":True},
        "room":{"dimensions_m":None,"walls":"single room, full topology not observable",
                "layout_source":"unresolved_camera_geometry"},
        "observed_objects":[
            {"id":o["id"],"category":o["category"],"visible":o["observed"],
             "confidence":o["confidence"],"screen_region":o["screen_region"],
             "estimated_size_m":o["estimated_size_m"],
             "size_is_provisional":o["estimated_size_m"] is not None,
             "likely_support":o["likely_support"]}
            for o in obs["objects"]
        ],
        "image_relations_only":obs["spatial_relations"],
        "frozen_constraints":matched,
        "additional_furnishings":{
            "chair":"observed, optional non-script environment geometry",
            "cabinet":"observed, optional non-script environment geometry",
            "shelf":"observed, optional non-script environment geometry"
        },
        "unresolved_required_entities":["key_K","east_door_wall_binding","north_table_wall_binding"],
        "layout_compilation_status":"BLOCKED_RECONCILIATION_REQUIRED",
        "do_not_compile_until":["east-door world-wall relation reconciled","K identity/placement fixed",
                                "metric assumption/version approval"],
        "notes":["This is a single-image semantic proposal, not a reconstructed 3D scene.",
                 "Text prompt and story were not given to the blind vision executor.",
                 "Do not infer hidden geometry or absolute azimuth from screen positions."]
    }
    review={
        "kind":"war96_a1_comparison","status":"A1_IMAGE_STAGE_FAILS_REQUIRED_STORY_CONSTRAINTS",
        "source_image_sha256":digest(IMAGE),"blind_observations_sha256":digest(OBS),
        "baseline_b_sha256":digest(B),"observed_object_count":len(obs["objects"]),
        "proposed_relation_count":len(obs["spatial_relations"]),
        "gates":gates,
        "observations":{
            "visual_plausibility":"Single modest office with desk, chair, left storage furnishing; proportion and negative floor space appear coherent (qualitative only)",
            "same_wall_door_conflict":"Independent blind vision model reports door and desk at same rear wall, while frozen script requires east wall door and north wall table",
            "key_identity":"Image-only agent does not label any key; small dark tabletop mark remains unknown",
            "cardinality":"Absolute north/east cannot be recovered from this perspective photo",
            "relation_direction_quality":"Blind relation table says table in_front_of chair; this is likely reversed in the visible scene. Retain raw observation, mark untrusted",
            "extra_furniture":"Chair, cabinet, shelf are image-derived optional scene enrichment, not mandatory script props",
            "baseline_b":"B0 had valid declared cardinal binding and explicit key, but only simple proxy furniture and basic visual polish"
        },
        "evidence_limits":[
            "One seed and one generated image; no repeated prompt comparison",
            "No evidence generated image has consistent reverse view or hidden geometry",
            "No image-to-Blender stage executed because required constraints failed",
            "Estimated metric sizes from door are not measured facts",
            "No formal user visual acceptance or final DirectorPlan approval"
        ],
        "next_gate":"Review image and constraints; choose a targeted image edit with same door/key requirements or manually reconcile to a versioned plan, without rewriting B source."
    }
    save_new(A/"scene-proposal-a1.json",candidate)
    save_new(A/"comparison-a1.json",review)
    print(json.dumps({"image_sha256":digest(IMAGE),"source_objects":len(obs["objects"]),
                      "relations":len(obs["spatial_relations"]),"status":review["status"],
                      "proposal_sha256":digest(A/"scene-proposal-a1.json"),
                      "comparison_sha256":digest(A/"comparison-a1.json")},ensure_ascii=False,indent=2))

if __name__=="__main__":main()
