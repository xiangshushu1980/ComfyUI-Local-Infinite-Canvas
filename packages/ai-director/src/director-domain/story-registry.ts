import { spawnSync } from "node:child_process";
import { constants, closeSync, lstatSync, openSync, realpathSync } from "node:fs";
import { join } from "node:path";
export type StoryEntry={projectId:string;canvasId:string;ordinal:number;authorityRoot?:string};
const helper=String.raw`
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [root,mode,p,c,authority,oldRoot,expectedSha]=process.argv.slice(1);
const file=path.join(root,'stories.json');
function valid(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s)}
function load(){
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
 try{if(!fs.fstatSync(fd).isFile())throw Error('invalid registry file');return JSON.parse(fs.readFileSync(fd,'utf8'))}finally{fs.closeSync(fd)}
}
function save(d){
 const tmp=path.join(root,'.stories-'+crypto.randomUUID());
 const fd=fs.openSync(tmp,'wx',0o600);
 try {try{fs.writeFileSync(fd,JSON.stringify(d));fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 fs.renameSync(tmp,file);
 const dir=fs.openSync(root,'r');try{fs.fsyncSync(dir)}finally{fs.closeSync(dir)}
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
let d;
try{d=load()}catch(e){if(mode==='init'&&e.code==='ENOENT'){d={version:1,entries:[]};save(d)}else throw e}
if(!d||d.version!==1||!Array.isArray(d.entries))throw Error('invalid registry');
const ps=new Set(),cs=new Set(),ns=new Set(),roots=new Set();
for(const e of d.entries){
 if(!e||!valid(e.projectId)||!valid(e.canvasId)||e.projectId===e.canvasId||!Number.isSafeInteger(e.ordinal)||e.ordinal<1||e.ordinal>2147483647||ps.has(e.projectId)||cs.has(e.canvasId)||ns.has(e.ordinal))throw Error('invalid registry entry');
 if(e.authorityRoot!==undefined){
  if(typeof e.authorityRoot!=='string'||!path.isAbsolute(e.authorityRoot)||path.normalize(e.authorityRoot)!==e.authorityRoot||roots.has(e.authorityRoot))throw Error('invalid registry authority root');
  roots.add(e.authorityRoot);
 }
 ps.add(e.projectId);cs.add(e.canvasId);ns.add(e.ordinal);
}
if(mode==='init'){process.stdout.write('null');return}
if(mode==='list'){process.stdout.write(JSON.stringify(d.entries));return}
if(!valid(p)||!valid(c)||p===c)throw Error('invalid binding');
let e=d.entries.find(e=>e.projectId===p);
if(e&&e.canvasId!==c||!e&&cs.has(c))throw Error('registry binding mismatch');
if(!e&&mode==='register'){
 e={projectId:p,canvasId:c,ordinal:d.entries.reduce((n,e)=>Math.max(n,e.ordinal),0)+1};
 if(e.ordinal>2147483647)throw Error('registry exhausted');
 d.entries.push(e);save(d);
}
if(!e)throw Error('story not registered');
if(mode==='bind'||mode==='transfer'){
 if(!authority||fs.realpathSync(authority)!==authority||!fs.statSync(authority).isDirectory())throw Error('invalid canonical story root');
 if(d.entries.some(x=>x!==e&&x.authorityRoot===authority))throw Error('story root already bound');
 if(mode==='bind'){
  if(e.authorityRoot&&e.authorityRoot!==authority)throw Error('story authority already bound; verified transfer required');
  if(!e.authorityRoot){
   if(fs.existsSync(path.join(authority,'director-loop.lock')))throw Error('stop Director runtime before binding');
   const dbFile=path.join(authority,'domain.sqlite');
   if(fs.existsSync(dbFile)){
    if(fs.realpathSync(dbFile)!==dbFile||!fs.lstatSync(dbFile).isFile())throw Error('invalid story database path');
    const db=new (require('node:sqlite').DatabaseSync)(dbFile,{readOnly:true});
    try{const rows=db.prepare('SELECT id,canvas_id FROM projects').all();if(rows.length!==1||rows[0].id!==p||rows[0].canvas_id!==c)throw Error('authority database binding mismatch')}finally{db.close()}
   }else if(fs.readdirSync(authority).length)throw Error('new story root must be empty');
   e.authorityRoot=authority;save(d);
  }
 }else{
  if(e.authorityRoot!==oldRoot||authority===oldRoot)throw Error('story authority transfer mismatch');
  if(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==expectedSha)throw Error('registry changed during recovery transfer');
  // Caller is the offline verified transfer operation, holding both story locks.
  if(!fs.existsSync(path.join(oldRoot,'director-loop.lock'))||!fs.existsSync(path.join(authority,'director-loop.lock')))throw Error('recovery locks required');
  e.authorityRoot=authority;save(d);
 }
}
if(mode==='assert'){
 if(!e.authorityRoot)throw Error('story authority root not bound; explicit registration required');
 if(e.authorityRoot!==authority)throw Error('story authority root mismatch');
}
process.stdout.write(JSON.stringify(e));
`;
/** Trusted workspace root, not a client-supplied path. Initialization is explicit and
 * never attempted by lookup. Recovery of an old/missing registry requires operator action. */
export class StoryRegistry{
    private readonly root:string;
    constructor(root:string){this.root=realpathSync(root);if(!lstatSync(this.root).isDirectory())throw Error("invalid workspace root");}
    private execute(mode:"list"):StoryEntry[];
    private execute(mode:"init"|"register"|"read"|"bind"|"assert"|"transfer",projectId?:string,canvasId?:string,authority?:string,oldRoot?:string,expectedSha?:string):StoryEntry|null;
    private execute(mode:"init"|"register"|"read"|"bind"|"assert"|"transfer"|"list",projectId="",canvasId="",authority="",oldRoot="",expectedSha=""):StoryEntry|null|StoryEntry[]{
        const lock=join(this.root,"registry.lock"), file=join(this.root,"stories.json");
        if(mode==="init"){
            // Refuse to recreate a lost lock for an existing registry.
            let hasFile=false;try{lstatSync(file);hasFile=true;}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e;}
            if(!hasFile){closeSync(openSync(lock,"wx",0o600));}
        }
        const fd=openSync(lock,constants.O_RDWR|constants.O_NOFOLLOW);
        try{
            if(!lstatSync(lock).isFile())throw Error("invalid registry lock");
            // Inherit the already-open lock descriptor; flock holds it through the helper.
            const result=spawnSync("/bin/sh",["-c",'flock -x -w 5 3 && exec "$@"',"registry",process.execPath,"-e","(()=>{"+helper+"})()",this.root,mode,projectId,canvasId,authority,oldRoot,expectedSha],{stdio:["ignore","pipe","pipe",fd],encoding:"utf8",timeout:10000});
            if(result.error||result.status!==0)throw Error("story registry rejected: "+(result.stderr||result.error?.message||"lock unavailable").slice(0,500));
            return JSON.parse(result.stdout) as StoryEntry|null|StoryEntry[];
        }finally{closeSync(fd);}
    }
    initialize(){this.execute("init");}
    list(){return this.execute("list");}
    register(p:string,c:string){return this.execute("register",p,c)!;}
    read(p:string,c:string){return this.execute("read",p,c)!;}
    /** Explicit trusted operator registration; runtime never calls bindAuthority. */
    bindAuthority(p:string,c:string,root:string){return this.execute("bind",p,c,realpathSync(root))!;}
    assertAuthority(p:string,c:string,root:string){return this.execute("assert",p,c,realpathSync(root))!;}
    /** Internal commit step of transferIdentityRestore, not an HTTP/MCP operation. */
    commitVerifiedTransfer(p:string,c:string,oldRoot:string,newRoot:string,registrySha:string){
        return this.execute("transfer",p,c,realpathSync(newRoot),realpathSync(oldRoot),registrySha)!;
    }
}

