import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { TaskStore } from "./task-store.js";
const [root,mode,arg]=process.argv.slice(2);
const s=new TaskStore(root);
try{
    if(mode==="claim") console.log(JSON.stringify(s.claim("story",arg)));
    else if(mode==="intent"||mode==="external"||mode==="send"){
        const request=s.beginSend(JSON.parse(arg));
        if(mode==="send"){console.log(request===null?"denied":"allowed");if(request) appendFileSync(join(root,"external-calls"),"call\n");}
        else{
            if(!request) throw new Error("expected send");
            if(mode==="external") appendFileSync(join(root,"external-calls"),"call\n");
            process.exit(73);
        }
    }else throw new Error("unknown mode");
}finally{s.close();}
