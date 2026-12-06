/** Local personal Director host: no hard-coded canvas IDs or project UI. */
import {PersonalCanvasPool} from "./personal-canvas-pool.js";
import {createDirectorReadServer} from "./read-http.js";
const root=process.env.RUN_ROOT;
if(!root)throw Error("RUN_ROOT is required");
const pool=new PersonalCanvasPool(root);
const lookup=pool.lookup;
const server=createDirectorReadServer({token:"",localPersonal:true,origin:"http://canvas.localhost",lookup,prepareCanvas:pool.prepare,operator:{owner:"",reviewer:"",lookup}});
server.listen(17380,"127.0.0.1",()=>console.log("DIRECTOR_READY"));
let stopping=false;
const stop=async()=>{if(stopping)return;stopping=true;server.closeAllConnections();server.close();await pool.stop();process.exit(0);};
process.once("SIGTERM",stop);process.once("SIGINT",stop);
