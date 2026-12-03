import {test} from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import {CanvasSession} from "../canvas/session.js";
import {createCanvasHttpApp} from "./http.js";
test("canonical local canvas hostname retains same-origin restrictions",async()=>{
 const server=createCanvasHttpApp({url:"http://127.0.0.1:3000"},new CanvasSession()).listen(0,"127.0.0.1");
 try{
  await new Promise<void>(r=>server.once("listening",r));
  const port=(server.address() as {port:number}).port;
  const req=(host:string,origin?:string,path="/health")=>new Promise<number>((resolve,reject)=>{
   const r=http.request({host:"127.0.0.1",port,path,headers:{host,...origin?{origin}:{}}},res=>{res.resume();resolve(res.statusCode!)});r.on("error",reject);r.end();
  });
  assert.equal(await req("canvas.localhost"),200);
  assert.equal(await req("127.0.0.1"),200);
  assert.equal(await req("external.example"),403);
  assert.equal(await req("canvas.localhost","http://external.example","/api/storage/projects"),403);
  assert.notEqual(await req("canvas.localhost","http://canvas.localhost","/api/storage/projects"),403);
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()))}
});
