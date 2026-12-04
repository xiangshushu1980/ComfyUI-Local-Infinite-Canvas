import type { Express } from "express";
import { DirectorTextError, directorTextRequest, type DirectorTextRuns } from "../models/director-text.js";

export function mountDirectorText(app: Express, runs: DirectorTextRuns) {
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
