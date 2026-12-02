import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { hash } from "../director-domain/store.js";
import { compileProfessional, verifyProfessionalHandoff } from "./professional-compiler.js";

test("frozen two-shot handoff compiles via current Gateway and pinned offline workflow planner",()=>{
    const fixtures=process.env.DIRECTOR_TEST_FIXTURES;
    const runner=process.env.DIRECTOR_TEST_RUNNER;
    assert.ok(fixtures && runner);
    const root=mkdtempSync(join(tmpdir(),"war169-compiler-"));
    try {
        const plan=readFileSync("director-contract/war35/cross-shot-once.example.v0.1.0.json");
        const evidence=join(fixtures,"docs/validation/WAR-44/I3b3a-evidence");
        const handoff=readFileSync(join(evidence,"historical-handoff.json")),sha=hash(handoff);
        const dir=join(root,"handoffs",sha);
        mkdirSync(dir,{recursive:true});
        writeFileSync(join(dir,"handoff.json"),handoff);
        writeFileSync(join(dir,"package.json"),plan);
        writeFileSync(join(dir,"prompt.txt"),readFileSync(join(evidence,"historical-prompt.txt")));
        writeFileSync(join(dir,"reference.png"),readFileSync(join(fixtures,"docs/validation/WAR-122/cases/creek-reference.png")));
        const result=JSON.parse(compileProfessional(root,process.env.WAR35_PYTHON||"python3",{script:runner,sha256:hash(readFileSync(runner))},sha,plan,"1".repeat(64)).toString());
        assert.equal(result.professional,true);
        assert.equal(result.executionEnabled,false);
        assert.equal(result.handoffSha256,sha);
        assert.deepEqual(result.expectedMedia,{width:1024,height:576,fps:24,frames:192,audio:true});
        assert.throws(()=>verifyProfessionalHandoff(root,sha,Buffer.from("wrong")));
        writeFileSync(join(dir,"prompt.txt"),"tampered");
        assert.throws(()=>verifyProfessionalHandoff(root,sha,plan));
    } finally { rmSync(root,{recursive:true,force:true}); }
});
