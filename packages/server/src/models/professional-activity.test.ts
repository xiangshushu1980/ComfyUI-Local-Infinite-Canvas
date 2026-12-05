import {test} from "node:test";
import assert from "node:assert/strict";
import {operationTargets,operationResultTargets} from "./professional-activity.js";
test("NPC tracks only explicit current-run targets, including multi-node layout and knowledge",()=>{
    assert.deepEqual(operationTargets("canvas_get_state",{}),[]);
    assert.deepEqual(operationTargets("canvas_get_nodes",{ids:["a","b","a"]}),["a","b"]);
    assert.deepEqual(operationTargets("canvas_apply_ops",{ops:[{type:"move_nodes",items:[{id:"a"},{id:"b"}]},{type:"set_group_members",groupId:"g",nodeIds:["b","c"]},{type:"delete_node",id:"d"}]}),["a","b","g","c","d"]);
    assert.deepEqual(operationTargets("script_candidate_stage",{}),["source:S"]);
    assert.deepEqual(operationTargets("knowledge_read",{ref:"N@4"}),["script:overall"]);
    assert.deepEqual(operationTargets("knowledge_document_save",{documentId:"MD-note"}),["document:MD-note"]);
    assert.deepEqual(operationResultTargets("script_present",{nodeIds:["a","b"]}),["a","b"]);
    assert.deepEqual(operationResultTargets("canvas_create_text_nodes",{createdNodeIds:["c"]}),["c"]);
});
