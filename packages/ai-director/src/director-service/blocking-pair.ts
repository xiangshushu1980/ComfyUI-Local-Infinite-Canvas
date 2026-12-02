import type {CameraEvidenceRef} from "./professional-frame.js";
/** All rows must have passed the real artifact verifier before this final join.
 * No ID, hash or proof from a caller can authorize a pair by itself. */
export function assertVerifiedCameraPair(a:CameraEvidenceRef,b:CameraEvidenceRef,baseline?:{
    firstEvidenceKind:string;firstPlanSha256:string;firstPlanVersion:string;registeredBasePlanVersion:string;
    secondPlanSha256:string;firstSourceBlendSha256:string;
}){
    if(a.shotId!=="S01"||b.shotId!=="S02"||a.attemptId===b.attemptId||a.sceneRevision!==b.sceneRevision)throw Error("camera pair must bind S01/S02 and same SceneMap revision");
    if(a.local||b.local){
        if(a.local||!b.local||!baseline||baseline.firstEvidenceKind!=="blender-cpu-blocking-review"||
            !a.bundleSha256||a.bundleSha256!==b.bundleSha256||
            baseline.firstPlanVersion!==baseline.registeredBasePlanVersion||
            baseline.firstPlanSha256!==b.local.basePlanSha256||
            baseline.secondPlanSha256!==b.local.currentPlanSha256||
            a.outputBlendSHA256!==b.local.baseBlendSHA256||
            baseline.firstSourceBlendSha256!==b.local.sourceBlendSHA256||
            a.outputBlendSHA256===b.outputBlendSHA256)throw Error("local camera pair must bind the exact original shared baseline");
    }else if((a.bundleSha256||b.bundleSha256)&&(a.bundleSha256!==b.bundleSha256||a.outputBlendSHA256!==b.outputBlendSHA256))throw Error("blocking pair must share one exact bundle");
}
