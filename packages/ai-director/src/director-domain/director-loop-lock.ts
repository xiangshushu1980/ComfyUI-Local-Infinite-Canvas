import {spawnSync} from "node:child_process";
import {constants,openSync,closeSync,fstatSync,lstatSync,realpathSync} from "node:fs";
import {join} from "node:path";

/** Linux/WSL local filesystem lock. The inode is permanent; never unlink it.
 * flock on an inherited descriptor locks the same open file description as
 * the parent. Kernel release on exit (including SIGKILL/reboot) avoids PID
 * reuse, timestamps and stale-file deletion races. Upgrade only with the
 * legacy wx/unlink runtime stopped; legacy empty files have no owner identity. */
export class DirectorLoopLock {
    readonly root:string;
    private fd:number|undefined;
    constructor(root:string){
        this.root=realpathSync(root);
        const path=join(this.root,"director-loop.lock");
        const fd=openSync(path,constants.O_RDWR|constants.O_CREAT|constants.O_NOFOLLOW|constants.O_NONBLOCK,0o600);
        try{
            const stat=fstatSync(fd);
            if(!stat.isFile()||stat.nlink!==1)throw Error("invalid Director runtime lock file");
            const result=spawnSync("flock",["-x","-n","-E","75","3"],{stdio:["ignore","pipe","pipe",fd],timeout:5000});
            if(result.error||result.status!==0){
                if(result.status===75)throw Error("EEXIST: stop Director runtime before acquiring occupied lock");
                throw Error("Director flock unavailable or failed",{cause:result.error});
            }
            const current=lstatSync(path);
            if(current.dev!==stat.dev||current.ino!==stat.ino)throw Error("Director runtime lock replaced");
            this.fd=fd;
        }catch(e){closeSync(fd);throw e;}
    }
    assertFor(root:string){
        if(this.fd===undefined||this.root!==realpathSync(root))throw Error("recovery locks required");
        const s=fstatSync(this.fd),p=lstatSync(join(this.root,"director-loop.lock"));
        if(s.dev!==p.dev||s.ino!==p.ino||s.nlink!==1)throw Error("Director runtime lock replaced");
    }
    close(){if(this.fd!==undefined){closeSync(this.fd);this.fd=undefined;}}
}
