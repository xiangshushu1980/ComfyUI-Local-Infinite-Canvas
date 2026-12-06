import { useState } from "react";
import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { h3PromptExamples } from "@workbench/services/api/h3-prompt-examples";
import { CanvasDialog } from "./canvas-dialog";

export function H3PromptLibraryDialog({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (prompt: string) => void }) {
    const [selected, setSelected] = useState(h3PromptExamples[0].id);
    const item = h3PromptExamples.find(example => example.id === selected) ?? h3PromptExamples[0];
    return <CanvasDialog title="H3 精选提示词" open={open} onClose={onClose} width={940}>
        <div className="grid min-w-0 gap-4 sm:grid-cols-[210px_minmax(0,1fr)]" data-canvas-no-zoom onWheel={event => event.stopPropagation()}>
            <aside className="space-y-2">
                <p className="text-xs opacity-70">真实案例 · 原始提示词</p>
                {h3PromptExamples.map(example => <button key={example.id} type="button" aria-pressed={selected === example.id}
                    className={"w-full rounded-lg border px-3 py-2 text-left text-sm " + (selected === example.id ? "border-current bg-current/5" : "border-current/15 hover:bg-current/5")}
                    onClick={() => setSelected(example.id)}>
                    <div className="font-medium">{example.title}</div>
                    <div className="mt-1 text-xs opacity-70">{example.references.length} 张参考图 · {(example.frames / 24).toFixed(2)} 秒</div>
                </button>)}
                <div className="space-y-2 border-t border-current/15 pt-3 text-xs">
                    <p className="font-medium">官方学习资料</p>
                    <a className="block underline" href="https://github.com/MiniMax-AI/MiniMax-H3" target="_blank" rel="noreferrer">官方可复现示例与成片</a>
                    <a className="block underline" href="https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/ref-en.txt" target="_blank" rel="noreferrer">Ref2VA 六段式写作手册</a>
                    <a className="block underline" href="https://github.com/MiniMax-AI/MiniMax-H3/blob/main/skills/h3-prompt-writing/references/base-en.txt" target="_blank" rel="noreferrer">文生视频与首尾帧写作手册</a>
                    <p className="opacity-60">其他生成模式及音视频参考示例仅供学习，不直接填入当前纯图片 Ref2VA。</p>
                </div>
            </aside>
            <section className="min-w-0 space-y-3">
                <h3 className="text-sm font-semibold">{item.title}</h3>
                <div className="text-xs opacity-70">{item.backend} · {item.size} · {item.frames} 帧 · Seed {item.seed} · <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="underline">{item.source}</a></div>
                <video key={item.id} src={item.video.url} controls preload="metadata" className="max-h-[240px] w-full rounded-lg bg-black" />
                <div className="flex flex-wrap gap-2">
                    {item.references.map((ref, i) => <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="w-24 rounded border border-current/15 p-1 text-xs">
                        <img src={ref.url} alt={ref.role} className="h-16 w-full rounded object-contain"/>
                        <span className="block text-center">图 {i + 1} · {ref.role}</span>
                    </a>)}
                </div>
                <p className="text-xs"><strong>学习重点：</strong>{item.lesson}</p>
                <p className="text-xs opacity-80"><strong>实际评价：</strong>{item.review}</p>
                <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-current/15 p-3 text-xs leading-relaxed" tabIndex={0}>{item.prompt}</pre>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs opacity-70">仅替换提示词；请自行按顺序连接参考图，并调整帧数及参数。</p>
                    <Button type="button" size="sm" onClick={() => { onSelect(item.prompt); onClose(); }}>填入提示词</Button>
                </div>
            </section>
        </div>
    </CanvasDialog>;
}
