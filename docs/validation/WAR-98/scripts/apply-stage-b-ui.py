from pathlib import Path
root=Path("/home/sean/projects/canvas-lab")
page=root/"infinite-canvas/web/src/pages/canvas/project.tsx"
s=page.read_text()
a='import { useCanvasStore } from "@/stores/canvas/use-canvas-store";'
b='import { loadCanvasViewport, saveCanvasViewport, useCanvasStore } from "@/stores/canvas/use-canvas-store";'
assert s.count(a)==1
s=s.replace(a,b)
a='    const hydrated = useCanvasStore((state) => state.hydrated);'
assert s.count(a)==1
s=s.replace(a,a+'\n    const persistenceError = useCanvasStore((state) => state.persistenceError);')
a='    const viewportSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);'
assert s.count(a)==1
s=s.replace(a,a+'\n    const skipInitialContentSaveRef = useRef<string | null>(null);')
a='                setViewport(project.viewport);'
assert s.count(a)==1
s=s.replace(a,'                setViewport(loadCanvasViewport(projectId, project.viewport));')
a='                setLoadedProjectId(projectId);'
assert s.count(a)==1
s=s.replace(a,'                skipInitialContentSaveRef.current = projectId;\n'+a)
a='''        if (loadedProjectId !== projectId || historyPausedRef.current) return;
        updateProject(projectId, { nodes, connections, chatSessions, activeChatId, backgroundMode, showImageInfo });'''
b='''        if (loadedProjectId !== projectId || historyPausedRef.current || persistenceError) return;
        if (skipInitialContentSaveRef.current === projectId) {
            skipInitialContentSaveRef.current = null;
            return;
        }
        updateProject(projectId, { nodes, connections, chatSessions, activeChatId, backgroundMode, showImageInfo });'''
assert s.count(a)==1
s=s.replace(a,b)
a='''            updateProject(projectId, { viewport: viewportRef.current });'''
assert s.count(a)==1
s=s.replace(a,'            saveCanvasViewport(projectId, viewportRef.current);')
a='    if (projectLoadFailed && !projectLoaded) {'
assert s.count(a)==1
s=s.replace(a,'''    if (persistenceError) {
        return <main role="alert" className="flex h-full flex-col items-center justify-center gap-4 p-8 text-red-700 dark:text-red-400">
            <h1 className="text-xl font-semibold">Canvas 持久化已暂停，禁止继续写入</h1>
            <p>{persistenceError}</p>
            <p>请先核验数据与备份；若为多窗口冲突，请重新加载页面。</p>
        </main>;
    }
''' +a)
page.write_text(s)
index=root/"infinite-canvas/web/src/pages/canvas/index.tsx"
s=index.read_text()
a='    const hydrated = useCanvasStore((state) => state.hydrated);'
assert s.count(a)==1
s=s.replace(a,a+'\n    const persistenceError = useCanvasStore((state) => state.persistenceError);')
a='    if (hydrated && (mode === "new" || mode === "recent"))'
assert s.count(a)==1
s=s.replace(a,'''    if (persistenceError) return <main role="alert" className="flex h-full flex-col items-center justify-center gap-4 p-8 text-red-700 dark:text-red-400">
        <h1 className="text-xl font-semibold">Canvas 持久化已暂停，禁止继续写入</h1>
        <p>{persistenceError}</p><p>请先核验备份和 v2 数据，再重新加载。</p>
    </main>;

''' + a)
index.write_text(s)
print("Canvas project & library modified")
