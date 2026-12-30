"""WAR-116 reusable camera trajectory geometry QA, no render, no Blender process.
Takes a frozen camera trajectory JSON, evaluates movement magnitude, speed and aim.
Thresholds are provisional director-intent heuristics, not collision or visual proof.
"""
import json,math,sys,statistics
from pathlib import Path
p=Path(sys.argv[1])
out=Path(sys.argv[2])
j=json.loads(p.read_text());fs=j["frames"]
n=len(fs);fps=j["fps"]
positions=[f["loc"] for f in fs]
def dist(a,b):return math.dist(a,b)
path=sum(dist(a,b) for a,b in zip(positions[:-1],positions[1:]))
net=dist(positions[0],positions[-1])
duration=(fs[-1]["frame"]-fs[0]["frame"])/fps
speeds=[dist(a,b)*fps for a,b in zip(positions[:-1],positions[1:])]
target=j.get("target")
dr0=dist(positions[0],target) if target else None
dr1=dist(positions[-1],target) if target else None
push_ratio=(dr0-dr1)/dr0 if dr0 else None
# A proxy to communicate director perceptibility, not a tested human visibility model.
criteria={
"moves_at_all":net>0.1,
"clear_forward_push_distance_ratio":push_ratio is not None and push_ratio>=0.35,
"minimum_forward_speed_heuristic":statistics.mean(speeds)>=0.2,
"no_frame_jump_heuristic":max(speeds)<2.0,
"consistent_motion_direction":path>0 and net/path>=0.9
}
data={"status":"MEASURED","source":str(p),"frames":n,"fps":fps,"duration_seconds":round(duration,4),
"path_length_m":round(path,4),"start_end_distance_m":round(net,4),
"mean_speed_m_s":round(statistics.mean(speeds),4),"peak_speed_m_s":round(max(speeds),4),
"distance_to_target_first_m":round(dr0,4) if dr0 else None,
"distance_to_target_last_m":round(dr1,4) if dr1 else None,
"target_distance_change_fraction":round(push_ratio,4) if push_ratio is not None else None,
"camera_fov_deg":round(math.degrees(fs[0]["fov_x_rad"]),2),
"criteria":criteria,
"assessment":"MOTION_EXISTS_BUT_VISUAL_SALIENCE_NOT_PROVEN",
"limitations":["No rendered image or viewport screenshot comparison","No real 3DGS mesh collision or occlusion check","Heuristic thresholds only, can be tuned by user feedback"]}
out.write_text(json.dumps(data,indent=2,ensure_ascii=False))
print(json.dumps(data,indent=2,ensure_ascii=False))
