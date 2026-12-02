import {StoryRegistry} from "./story-registry.js";
import {verifyIdentityRestore,transferIdentityRestore} from "./business-recovery.js";
const args=process.argv.slice(2);
const transfer=args[0]==="--transfer";
if(transfer)args.shift();
const [currentStory,currentWorkspace,candidateStory,candidateWorkspace,projectId,canvasId,...extra]=args;
if(args[0]==="--bind"){
    try{
        if(args.length!==5)throw Error("Usage: --bind WORKSPACE STORY PROJECT_ID CANVAS_ID");
        const [,workspace,story,p,c]=args;
        console.log(JSON.stringify(new StoryRegistry(workspace).bindAuthority(p,c,story),null,2));
    }catch(e){console.error(e instanceof Error?e.message:"binding rejected");process.exitCode=1;}
}else
if(!currentStory||!currentWorkspace||!candidateStory||!candidateWorkspace||!projectId||!canvasId||extra.length){
    console.error("Usage: node dist/director-domain/business-recovery-cli.js [--transfer] CURRENT_STORY CURRENT_WORKSPACE CANDIDATE_STORY CANDIDATE_WORKSPACE PROJECT_ID CANVAS_ID");
    process.exitCode=2;
}else try{
    console.log(JSON.stringify((transfer?transferIdentityRestore:verifyIdentityRestore)({story:currentStory,workspace:currentWorkspace},{story:candidateStory,workspace:candidateWorkspace},{projectId,canvasId}),null,2));
}catch(e){console.error(e instanceof Error?e.message:"recovery rejected");process.exitCode=1;}
