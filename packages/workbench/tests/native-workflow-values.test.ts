import assert from "node:assert/strict";
import {test} from "node:test";
import {reconcileNativeValues,validWorkflowValue,nativeWorkflowOptions,nativeWorkflowSelectionSchema,type WorkflowField,type NativeWorkflowDescriptor} from "@infinite-canvas/shared/local-workflow";
import {nodeMetadataSchema} from "@infinite-canvas/shared/canvas/schema/canvas";

test("registered local values keep compatible values and diagnose incompatible and removed keys",()=>{
    const fields:WorkflowField[]=[
        {key:"prompt",type:"textarea",required:true},
        {key:"width",type:"number",min:256,max:1024,step:32,default:512},
        {key:"length",type:"number",min:96,max:200,step:1,default:121},
        {key:"seed",type:"number",min:1,max:2147483647,step:1},
        {key:"newParameter",type:"boolean",default:true}
    ];
    const result=reconcileNativeValues(fields,{width:768,length:300,old:3});
    assert.deepEqual(result,{values:{width:768,newParameter:true},incompatible:["length"],removed:["old"]});
    assert.equal(validWorkflowValue(fields[1],769),false);
    assert.equal(validWorkflowValue(fields[1],768),true);
    assert.equal(validWorkflowValue(fields[3],""),false);
    const local={enabled:true,workflowId:"h3-fast-v1",revision:"rev",values:result.values};
    assert.deepEqual(nodeMetadataSchema.parse({model:"online::model",localWorkflow:local}),{model:"online::model",localWorkflow:local});
    assert.deepEqual(nativeWorkflowSelectionSchema.parse({...local,enabled:false}).values,result.values);
});
test("native options honor explicit capability and enabled independently from readiness",()=>{
    const make=(id:string,kind:"image"|"video",enabled:boolean):NativeWorkflowDescriptor=>({id,revision:"r",label:id,description:"",nativeGeneration:{enabled,kind,label:id},parameters:[],inputs:[],output:{kind,nodeId:"1",field:"out"},loras:[],resourceState:"unknown",missingResources:["offline"]});
    const catalog={executionAvailable:false,catalog:[make("q","image",true),make("h","video",true),make("off","image",false)]};
    assert.deepEqual(nativeWorkflowOptions(catalog,"image").map(d=>d.id),["q"]);
    assert.deepEqual(nativeWorkflowOptions(catalog,"video").map(d=>d.id),["h"]);
});
