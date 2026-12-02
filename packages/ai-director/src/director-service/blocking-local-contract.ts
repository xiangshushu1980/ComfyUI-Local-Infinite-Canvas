// WAR-159 I4b-1b: first, narrowly scoped local camera revision contract.
// This module cannot schedule work, publish an artifact or authorize compilation.
// A later CPU adapter must independently prove actual local geometry and reopen.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {isDeepStrictEqual} from "node:util";
import {z} from "zod";
import {hash} from "../director-domain/store.js";
import {verifyBlockingBundle} from "./blocking-review.js";

const digest=z.string().regex(/^[a-f0-9]{64}$/);
export const localBlockingIntent=z.object({
    projectId:z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    shotId:z.literal("S02"),
    sceneRevision:digest,
    motion:z.literal("BLOCKING_LOCAL_LENS"),
    seconds:z.literal(4),
    bundleSha256:digest,
    basePlanSha256:digest,
    lensMM:z.number().int().min(40).max(54),
}).strict();
export type LocalBlockingIntent=z.infer<typeof localBlockingIntent>;
export type LocalBlockingPlanProof={
    kind:"blocking-local-lens-plan/1";
    shotId:"S02";
    sharedBundleSha256:string;
    basePlanSha256:string;
    currentPlanSha256:string;
    sceneRevision:string;
    sourceBlendSha256:string;
    baseBlendSha256:string;
    baseLensMM:number;
    lensMM:number;
    seconds:4;
    sharedPlanScopeSha256:string;
    unchangedS01Sha256:string;
};
function scope(pkg:any){
    const {revisionId,shots,...shared}=pkg.plan;
    return {...pkg,plan:{...shared,shots:shots.map((s:any)=>s.id==="S02"?{id:s.id}:s)}};
}
/** Exact change contract for the first real I4b-1b experiment. Both packages must
 * still be validated/published by the existing formal Plan pipeline before use.
 * No caller-provided shared fingerprint is trusted. */
export function proveLocalLensPlan(baseBytes:Buffer,currentBytes:Buffer,baseRows:unknown,intent:LocalBlockingIntent,baseBlendSha256:string,sourceBlendSha256:string):LocalBlockingPlanProof{
    const i=localBlockingIntent.parse(intent);
    if(hash(baseBytes)!==i.basePlanSha256||!digest.safeParse(baseBlendSha256).success||!digest.safeParse(sourceBlendSha256).success)throw Error("local base identity mismatch");
    const base=JSON.parse(baseBytes.toString("utf8")),current=JSON.parse(currentBytes.toString("utf8"));
    const ordered=(p:any)=>Array.isArray(p?.plan?.shots)&&p.plan.shots.length===2&&p.plan.shots[0].id==="S01"&&p.plan.shots[1].id==="S02";
    if(!ordered(base)||!ordered(current)||typeof current.plan.revisionId!=="string"||!current.plan.revisionId||current.plan.revisionId===base.plan.revisionId)throw Error("local plan revision mismatch");
    if(!Array.isArray(baseRows)||baseRows.length!==4||!isDeepStrictEqual(baseRows.map(r=>[r.shot,r.frame]),[["S01",1],["S01",96],["S02",97],["S02",192]]))throw Error("local base frame inventory mismatch");
    const old=base.plan.shots[1],next=current.plan.shots[1];
    const before=baseRows[2].lens;
    if(before!==48||baseRows[3].lens!==before||i.lensMM===before||old.timing?.estimatedSeconds!==4||next.timing?.estimatedSeconds!==4)throw Error("local lens or duration mismatch");
    // The frozen WAR35 schema has no numeric camera field. Bind the typed
    // execution intent to one unambiguous exact description delta; no regex
    // inference of arbitrary natural-language camera edits.
    const desc=old.visualDesign?.description;
    if(typeof desc!=="string"||desc.split("固定48mm").length!==2)throw Error("local lens baseline description mismatch");
    const expected=structuredClone(base);
    expected.plan.revisionId=current.plan.revisionId;
    expected.plan.shots[1].visualDesign.description=desc.replace("固定48mm","固定"+i.lensMM+"mm");
    if(!isDeepStrictEqual(expected,current)||!isDeepStrictEqual(scope(base),scope(current)))throw Error("local change outside permitted S02 lens");
    return {kind:"blocking-local-lens-plan/1",shotId:"S02",sharedBundleSha256:i.bundleSha256,basePlanSha256:i.basePlanSha256,currentPlanSha256:hash(currentBytes),sceneRevision:i.sceneRevision,sourceBlendSha256,baseBlendSha256,baseLensMM:before,lensMM:i.lensMM,seconds:4,sharedPlanScopeSha256:hash(JSON.stringify(scope(base))),unchangedS01Sha256:hash(JSON.stringify(base.plan.shots[0]))};
}
/** Real frozen bundle verifier is mandatory at every local-plan proof creation. */
export function verifyLocalLensPlan(root:string,intent:LocalBlockingIntent,currentBytes:Buffer){
    const i=localBlockingIntent.parse(intent);
    const {dir,r}=verifyBlockingBundle(root,{projectId:i.projectId,shotId:i.shotId,sceneRevision:i.sceneRevision,motion:"BLOCKING_REVIEW",seconds:i.seconds,bundleSha256:i.bundleSha256},i.basePlanSha256);
    return proveLocalLensPlan(readFileSync(join(dir,"director-package.json")),currentBytes,r.frames,i,r.blendSHA256,r.sourceSHA256);
}
