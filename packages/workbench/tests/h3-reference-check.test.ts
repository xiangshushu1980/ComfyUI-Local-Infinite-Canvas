import test from "node:test";
import assert from "node:assert/strict";
import { inspectH3References } from "../src/lib/canvas/h3-reference-check";
test("standard references use subject definitions, actual input order and deduplicate",()=>{
 const c=inspectH3References("subject_definitions:\n<Subject 2> is the garden in <Picture 2>.\n<Subject 1> is the woman in <Picture 1>.\nsummary: <Picture 2> and <Picture 1>",1,4);
 assert.deepEqual(c.slots.map(s=>[s.index,s.context]),[[1,"<Subject 1> is the woman in <Picture 1>."],[2,"<Subject 2> is the garden in <Picture 2>."]]);
 assert.deepEqual(c.missing,[2]); assert.deepEqual(c.gaps,[]); assert.deepEqual(c.unused,[]);
});
test("cloud aliases, named refs, unsupported modality and gaps stay explicit",()=>{
 const c=inspectH3References("<image 2>: location\n@[char ref] is a woman\n<Audio 1> voice\n@[video ref] motion\n@Image5 prop",3,4);
 assert.deepEqual(c.slots.map(s=>s.index),[2,5]); assert.deepEqual(c.missing,[5]); assert.deepEqual(c.invalid,[5]); assert.deepEqual(c.unused,[1,3]); assert.deepEqual(c.gaps,[1,3,4]);
 assert.ok(c.named.includes("@[char ref]")); assert.ok(c.unsupported.includes("<Audio 1>")); assert.ok(c.unsupported.includes("@[video ref]")); assert.equal(c.namedContexts.length,1);
});
test("plain duration is not a media reference",()=>assert.deepEqual(inspectH3References("Create a video 15 seconds long.",0,4).unsupported,[]));

test("multimodal ordinals are independent",()=>{
 const p="subject_definitions: <Picture 1> character, <Video 1> motion, <Audio 1> voice, @Video2 pose.\nsummary: scene";
 const v=inspectH3References(p,1,3,"video"), a=inspectH3References(p,1,3,"audio");
 assert.deepEqual(v.slots.map(s=>s.index),[1,2]);assert.deepEqual(v.missing,[2]);assert.deepEqual(a.slots.map(s=>s.index),[1]);assert.deepEqual(a.missing,[]);
});
