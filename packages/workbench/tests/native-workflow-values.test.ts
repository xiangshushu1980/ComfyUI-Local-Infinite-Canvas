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

test("native submissions retain T2I without media and bind H3 to ordered local references", async () => {
    const { buildNativeWorkflowRequest, createH3PromptTemplate } = await import("../src/lib/canvas/native-workflow-request");
    const params: WorkflowField[] = [{ key: "prompt", type: "textarea", required: true }];
    const image: NativeWorkflowDescriptor = {
        id: "image-qwen21:t2i", revision: "r1", label: "Qwen", description: "",
        parameters: params, inputs: [], nativeGeneration: { enabled: true, kind: "image", label: "Qwen" },
        output: { kind: "image", nodeId: "1", field: "images" }, loras: [], resourceState: "ready", missingResources: [],
    };
    const video: NativeWorkflowDescriptor = {
        ...image, id: "h3-fast-v1", promptFormat: "h3-ref2va",
        inputs: [{ role: "reference", kind: "image", min: 0, max: 4 }],
        nativeGeneration: { enabled: true, kind: "video", label: "H3" },
        output: { kind: "video", nodeId: "2", field: "videos" },
    };
    const catalog = { executionAvailable: true, catalog: [image, video] };
    const selection = (workflowId: string) => ({ enabled: true, workflowId, revision: "r1", values: {} });
    const refs = ["second", "first"].map(id => ({ id, name: id, type: "image/png", storageKey: id }));
    const context = {
        prompt: createH3PromptTemplate(2, "keep the draft"), signal: new AbortController().signal,
        referenceImages: refs, referenceVideos: [], referenceAudios: [],
        textCount: 0, imageCount: 2, videoCount: 0, audioCount: 0,
    };
    assert.match(context.prompt, /<Picture 1>、<Picture 2>/);
    assert.match(context.prompt, /summary: keep the draft/);
    const partial = createH3PromptTemplate(2, "subject_definitions: <Picture 1> character, <Picture 2> setting\nsummary: first draft");
    assert.match(partial, /subject_definitions: <Picture 1> character, <Picture 2> setting/);
    assert.match(partial, /summary: first draft/);
    assert.equal(createH3PromptTemplate(2, partial), partial);
    const request = buildNativeWorkflowRequest(catalog, "video", selection(video.id), context);
    assert.deepEqual(request.inputs, refs.map(ref => ({ kind: "image", role: "reference", collection: "images", key: ref.id })));
    assert.equal(buildNativeWorkflowRequest(catalog, "video", selection(video.id), { ...context, prompt: "ordinary prompt" }).parameters.prompt,"ordinary prompt");
    assert.equal(buildNativeWorkflowRequest(catalog, "video", selection(video.id),
        { ...context, prompt: createH3PromptTemplate(1, "") }).inputs.length,2);
    assert.throws(() => buildNativeWorkflowRequest(catalog, "video", selection(video.id),
        { ...context, prompt: "Use <Picture 3>" }), /越界/);
    assert.throws(() => buildNativeWorkflowRequest(catalog, "video", selection(video.id),
        { ...context, referenceImages: [...refs, ...refs, refs[0]] }), /已选择 5 个/);
    assert.throws(() => buildNativeWorkflowRequest(catalog, "video", selection(video.id),
        { ...context, referenceImages: [{ ...refs[0], storageKey: undefined }, refs[1]] }), /保存到本地工作区/);
    assert.throws(() => buildNativeWorkflowRequest(catalog, "image", selection(image.id), context), /不支持所选参考素材类型/);
    assert.deepEqual(buildNativeWorkflowRequest(catalog, "image", selection(image.id), { ...context, referenceImages: [] }).inputs, []);
    assert.deepEqual(buildNativeWorkflowRequest(catalog, "video", selection(video.id),
        { ...context, prompt: createH3PromptTemplate(0, ""), referenceImages: [] }).inputs, []);
    const ambiguous = { ...video, inputs: [...video.inputs, { role: "source", kind: "image" as const, min: 1, max: 1 }] };
    assert.throws(() => buildNativeWorkflowRequest({ ...catalog, catalog: [ambiguous] }, "video",
        selection(video.id), context), /明确选择角色/);
});
