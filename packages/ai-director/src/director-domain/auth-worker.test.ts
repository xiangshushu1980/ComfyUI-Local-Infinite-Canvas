import { AuthorizedStore } from "./authorized-store.js";
const [root,taskId,bindings,config]=process.argv.slice(2);
const s=new AuthorizedStore(root,{user:{},reviewer:{},resource:{}},JSON.parse(config),{bindings:JSON.parse(bindings),simulation:true,clock:()=>1000});
try{console.log(JSON.stringify(s.claim("story",taskId)));}finally{s.close();}
