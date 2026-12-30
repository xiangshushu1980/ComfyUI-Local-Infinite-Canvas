import type { Express } from "express";
import { DirectorTextError, directorTextRequest, spawnProfessionalAgentRequest, professionalChatRequest, professionalManageRequest, professionalBranchRequest, subscriptionRecoveryRequest, professionalStopRequest, type DirectorTextRuns } from "../models/director-text.js";

export function mountDirectorText(app: Express, runs: DirectorTextRuns) {
    app.get("/api/models/professional-models/:role",async(req,res)=>{
        res.set("Cache-Control","no-store");
        const role=req.params.role,purpose=req.query.purpose;
        if((role!=="script"&&role!=="entity"&&role!=="director")||(purpose!=="interactive"&&purpose!=="coordinator"))return void res.status(400).json({error:"INVALID_MODEL_CANDIDATE_REQUEST"});
        try{res.json(await runs.modelCandidates(role,purpose));}catch{res.status(409).json({error:"MODEL_CANDIDATES_UNAVAILABLE"});}
    });
    app.get("/api/models/director-agents/:projectId",async(req,res)=>{
        try{res.json(await runs.listAgents(req.params.projectId));}catch(error){res.status(404).json({error:error instanceof DirectorTextError?error.message:"AGENTS_UNAVAILABLE"});}
    });
    app.post("/api/models/director-agents/spawn",async(req,res)=>{
        const input=spawnProfessionalAgentRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_AGENT_REQUEST"});
        try{res.status(201).json(await runs.spawn(input.data));}catch(error){res.status(409).json({error:error instanceof DirectorTextError?error.message:"SPAWN_FAILED"});}
    });
    app.post("/api/models/director-agents/manage",async(req,res)=>{
        const input=professionalManageRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_MANAGE_REQUEST"});
        try{res.json(await runs.manage(input.data));}catch(error){res.status(409).json({error:error instanceof DirectorTextError?error.message:"MANAGE_FAILED"});}
    });
    app.post("/api/models/director-agents/branch",async(req,res)=>{
        const input=professionalBranchRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_BRANCH_REQUEST"});
        try{res.json(await runs.switchBranch(input.data));}catch(error){res.status(409).json({error:error instanceof DirectorTextError?error.message:"BRANCH_SWITCH_FAILED"});}
    });
    app.post("/api/models/director-agents/subscription-recovery",async(req,res)=>{
        res.set("Cache-Control","no-store");
        const input=subscriptionRecoveryRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_RECOVERY_REQUEST"});
        try{res.json(await runs.recoverSubscription(input.data));}catch{res.status(409).json({error:"RECOVERY_CHECK_FAILED"});}
    });
    app.post("/api/models/director-agents/stop",async(req,res)=>{
        const input=professionalStopRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_STOP_REQUEST"});
        try{res.status(202).json(await runs.stop(input.data));}catch(error){res.status(409).json({error:error instanceof DirectorTextError?error.message:"STOP_FAILED"});}
    });
    app.post("/api/models/director-agents/chat",async(req,res)=>{
        const input=professionalChatRequest.safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:"INVALID_CHAT_REQUEST"});
        try{res.status(202).json(await runs.chat(input.data));}catch(error){res.status(409).json({error:error instanceof DirectorTextError?error.message:"CHAT_SUBMISSION_FAILED"});}
    });

    app.get("/api/models/director-text/stage-config",async(_req,res)=>{
        try{res.json(await runs.stageProfiles());}catch{res.status(409).json({error:"STAGE_CONFIG_UNAVAILABLE"});}
    });
    app.post("/api/models/director-text", async (req,res) => {
        const input = directorTextRequest.safeParse(req.body);
        if (!input.success) return void res.status(400).json({error:"INVALID_TEXT_REQUEST"});
        try { res.status(202).json(await runs.submit(input.data)); }
        catch (error) { res.status(409).json({error:error instanceof DirectorTextError ? error.message : "TEXT_SUBMISSION_FAILED"}); }
    });
    app.get("/api/models/director-text/:projectId/:threadId", async (req,res) => {
        try { res.json(await runs.read(req.params.projectId,req.params.threadId)); }
        catch (error) { res.status(404).json({error:error instanceof DirectorTextError ? error.message : "RUN_NOT_FOUND"}); }
    });
}
