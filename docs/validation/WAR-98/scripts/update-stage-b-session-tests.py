from pathlib import Path
p=Path('/home/sean/projects/canvas-lab/infinite-canvas/canvas-agent/src/canvas/session.test.ts')
s=p.read_text()
a='''    const dataUrl = "data:image/png;base64,aW1hZ2U=";
    session.setTurnAttachments("first",'''
b='''    const dataUrl = "data:image/png;base64,aW1hZ2U=";
    session.updateState(snapshot("attachment-test"), "first");
    session.setTurnAttachments("first",'''
assert s.count(a)==1;s=s.replace(a,b)
a='''test("tool result is accepted only from the request client", async (t) => {
    const session = new CanvasSession();
    const first = connect(session, "first");
    const second = connect(session, "second");
    t.after(() => {
        first.close();
        second.close();
    });
    session.activateClient("first");'''
b=a.replace('    session.activateClient("first");','    session.updateState(snapshot("first-canvas"), "first");\n    session.activateClient("first");')
assert s.count(a)==1;s=s.replace(a,b)
a='''test("closing a client rejects its pending tool requests", async () => {
    const session = new CanvasSession();
    const first = connect(session, "first");
    const result = session.callTool("canvas_create_text_node",'''
b=a.replace('    const result = session.callTool','    session.updateState(snapshot("closing-test"), "first");\n    const result = session.callTool')
assert s.count(a)==1;s=s.replace(a,b)
a='''    assert.equal(field(call, "name"), "canvas_apply_ops");
    session.resolveResult("second",'''
b='''    assert.equal(field(call, "name"), "canvas_apply_ops");
    assert.equal(field(call, "targetClientId"), "second");
    assert.equal(field(call, "expectedProjectId"), "canvas-second");
    session.resolveResult("second",'''
assert s.count(a)==1;s=s.replace(a,b)
anchor='''test("PoseAtlas 查询是只读站点工具，插图只路由到当前目标画布",'''
assert s.count(anchor)==1
s=s.replace(anchor,'''test("项目快照未就绪时拒绝写入而非猜测目标", async (t) => {
    const session = new CanvasSession();
    const first = connect(session, "first");
    t.after(() => first.close());
    await assert.rejects(session.callTool("canvas_create_text_node", { text: "unbound" }), /画布未就绪/);
    assert.equal(first.event("tool_call"), undefined);
});

'''+anchor)
p.write_text(s)
print('Added explicit project binding fixtures and assertions')
