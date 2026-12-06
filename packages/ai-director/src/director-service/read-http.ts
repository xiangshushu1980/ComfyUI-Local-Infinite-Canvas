/** Read-first adapter with optional explicitly authorized operator routes for the official Canvas SDK. The runtime is owned by the caller;
 * only an explicit personal-local prepare operation may initialize the current canvas through a caller-owned provisioner. */
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {operatorRoutes,operatorAuthorized,validateOperatorConfig,type OperatorConfig} from "./operator-http.js";
import type { DirectorRuntime } from "./runtime.js";
import { businessListInput,businessResolveInput,businessInspectInput } from "./business-query-schemas.js";

type ReadRuntime = Pick<DirectorRuntime,"bindingForCanvas"|"listBusiness"|"resolveBusiness"|"inspectBusiness">;
const canvasId=z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const routes={
    "/director/read/list":businessListInput.omit({projectId:true,sceneId:true}),
    "/director/read/resolve":businessResolveInput.omit({projectId:true,sceneId:true}),
    "/director/read/inspect":businessInspectInput.omit({projectId:true,sceneId:true}),
    "/director/read/context":z.object({canvasId,kind:z.enum(["resume","source","version","gate","take"]),ref:z.string().min(1).max(160).optional()}).strict(),
} as const;
export function createDirectorReadServer(options:{token:string;localPersonal?:boolean;origin:string;lookup:(canvasId:string)=>ReadRuntime|undefined;operator?:OperatorConfig;prepareCanvas?:(canvasId:string)=>DirectorRuntime;contextReader?:(canvasId:string,input:{kind:"resume"|"source"|"version"|"gate"|"take";ref?:string})=>unknown}){
    const {token,origin,lookup,operator}=options;
    if(options.prepareCanvas&&(!options.localPersonal||!operator))throw Error("canvas preparation requires personal local operator");
    if(!options.localPersonal){
        if(operator)validateOperatorConfig(operator,token);
        if(!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw Error("invalid Director read token");
    }
    const u=new URL(origin);
    if(u.origin!==origin||!["http:","https:"].includes(u.protocol)||!["127.0.0.1","localhost","canvas.localhost","[::1]"].includes(u.hostname))throw Error("invalid local Canvas origin");
    const secret=Buffer.from(token);
    return createServer(async(req,res)=>{
        const reply=(status:number,value:unknown)=>{
            res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","vary":"Origin"});
            res.end(JSON.stringify(value));
        };
        if(!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress??"")){reply(403,{ok:false,error:"LOCAL_ONLY"});return;}
        if((options.localPersonal||req.headers.origin!==undefined)&&req.headers.origin!==origin){reply(403,{ok:false,error:"ORIGIN_DENIED"});return;}
        if(req.headers.origin===origin){
            res.setHeader("access-control-allow-origin",origin);
            res.setHeader("access-control-allow-headers","content-type,x-director-read-token,x-director-authority");
            res.setHeader("access-control-allow-methods","POST,OPTIONS");
        }
        const route=req.url as keyof typeof routes;
        const op=operator&&Object.hasOwn(operatorRoutes,req.url??"")?operatorRoutes[req.url as keyof typeof operatorRoutes]:undefined;
        if(!op&&!Object.hasOwn(routes,route)){reply(404,{ok:false,error:"NOT_FOUND"});return;}
        if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
        if(req.method!=="POST"){reply(405,{ok:false,error:"METHOD_DENIED"});return;}
        const supplied=Buffer.from(typeof req.headers["x-director-read-token"]==="string"?req.headers["x-director-read-token"]:"");
        if(!options.localPersonal&&(supplied.length!==secret.length||!timingSafeEqual(supplied,secret))){reply(401,{ok:false,error:"READ_AUTH_REQUIRED"});return;}
        if(!options.localPersonal&&op&&(!operator||!operatorAuthorized(operator,op.role,req.headers["x-director-authority"]))){reply(403,{ok:false,error:"AUTHORITY_REQUIRED"});return;}
        try {
            if(req.headers["content-type"]?.split(";")[0]!=="application/json")throw Error("invalid content type");
            const chunks:Buffer[]=[];let size=0;
            for await(const chunk of req){size+=chunk.length;if(size>(op?2_100_000:8192)){reply(413,{ok:false,error:"INPUT_TOO_LARGE"});return;}chunks.push(Buffer.from(chunk));}
            const parsed=JSON.parse(Buffer.concat(chunks).toString("utf8"));
            if(op&&operator){
                const {canvasId:id,...input}=z.object({canvasId}).passthrough().parse(parsed);
                op.parse(input);
                let runtime=operator.lookup(id);
                if(!runtime&&options.localPersonal&&req.url==="/director/operator/script/state"){
                    reply(200,{ok:true,value:{binding:{canvasId:id},result:{bound:false,sourceImported:false,complete:false,tasks:[],attempts:[]}}});return;
                }
                if(!runtime&&options.localPersonal&&req.url==="/director/operator/script/prepare"&&options.prepareCanvas)runtime=options.prepareCanvas(id);
                if(!runtime){reply(404,{ok:false,error:"STORY_NOT_BOUND"});return;}
                const scope=runtime.bindingForCanvas(id);
                const result=op.run(runtime,input);
                if(req.url==="/director/operator/take/media"){
                    if(!Buffer.isBuffer(result))throw Error("invalid media");
                    res.writeHead(200,{"content-type":"video/mp4","content-length":result.length,"cache-control":"no-store","vary":"Origin"});
                    res.end(result);
                }else reply(200,{ok:true,value:{binding:scope,result}});
                return;
            }
            if(route==="/director/read/context"){
                const {canvasId:id,...input}=routes[route].parse(parsed);
                const runtime=lookup(id);
                if(!runtime){reply(404,{ok:false,error:"STORY_NOT_BOUND"});return;}
                if(!options.contextReader){reply(404,{ok:false,error:"CONTEXT_NOT_CONFIGURED"});return;}
                const scope=runtime.bindingForCanvas(id);
                const result=options.contextReader(id,input);
                reply(200,{ok:true,value:{binding:scope,result,observationOnly:true,authorityGranted:false}});return;
            }
            const input=routes[route].parse(parsed);
            const id=canvasId.parse(input.canvasId),runtime=lookup(id);
            if(!runtime){reply(404,{ok:false,error:"STORY_NOT_BOUND"});return;}
            const scope=runtime.bindingForCanvas(id);
            const value=route==="/director/read/list"?runtime.listBusiness({...input,...scope}):
                route==="/director/read/resolve"?runtime.resolveBusiness({...input,...scope,ref:"ref" in input?input.ref:""}):
                runtime.inspectBusiness({...input,...scope,ref:"ref" in input?input.ref:""});
            reply(200,{ok:true,value:{...value,binding:route==="/director/read/list"&&"binding" in value?value.binding:scope,observationOnly:true,authorityGranted:false}});
        }catch{if(!res.headersSent)reply(409,{ok:false,error:"DIRECTOR_READ_REJECTED"});}
    });
}
