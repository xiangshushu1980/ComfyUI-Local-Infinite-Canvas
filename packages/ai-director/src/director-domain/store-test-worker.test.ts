import { DomainStore } from "./store.js";
const [root,mode,parent,command,content]=process.argv.slice(2);
const store=new DomainStore(root);
try {
    if(mode==="stage-only") {
        store.blobs.put(Buffer.from(content));
        process.exit(73);
    }
    store.saveEntity({projectId:"story",canvasId:"canvas",objectId:"e1",expectedParent:parent,commandId:command,content:Buffer.from(content)});
    if(mode==="commit-exit") process.exit(74);
} catch(e) {
    if(e instanceof Error && e.message==="stale parent") process.exitCode=21;
    else throw e;
} finally {store.close();}
