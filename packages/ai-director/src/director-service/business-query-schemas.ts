import {z} from "zod";
import {queryKinds} from "../director-domain/business-query.js";
const id=z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const scope=z.object({projectId:id,canvasId:id,sceneId:id.optional()});
export const businessListInput=scope.extend({projectId:id.optional(),kind:z.enum(queryKinds).optional(),history:z.boolean().optional(),offset:z.number().int().min(0).max(100000).optional(),limit:z.number().int().min(1).max(100).optional()}).strict();
export const businessResolveInput=scope.extend({ref:z.string().min(1).max(128),expected:z.enum(queryKinds).optional()}).strict();
export const businessInspectInput=scope.extend({ref:z.string().min(1).max(160),expected:z.enum(queryKinds).optional()}).strict();
export const businessTools={
 director_list:{schema:businessListInput,path:"/director/business/list",description:"Read-only Director inventory for the explicitly bound Canvas ID. Discover projectId/sceneId here; optionally filter kind, history, limit (1–100), offset. Never grants approval or dispatch."},
 director_resolve:{schema:businessResolveInput,path:"/director/business/resolve",description:"Read-only exact Director identity resolution in the verified projectId + canvasId (+ optional sceneId). Prefer explicit versions S02.V1, SEG01.V1 or R2; unversioned ref is observation of current only. Returns original exact IDs/SHA. No authority."},
 director_inspect:{schema:businessInspectInput,path:"/director/business/inspect",description:"Read-only scoped status, frozen relationships and evidence metadata; accepts e.g. S02.V1, T04.A1, B01/manifest, BLK01/S01/preview, TAKE01/media. No raw private requests, history, lease or approval authority."}
} as const;

