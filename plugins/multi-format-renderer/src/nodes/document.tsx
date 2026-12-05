// 内容渲染节点:同一个节点按 metadata.format 渲染 HTML、Markdown 或 SVG,格式在编辑态顶部切换。
import { FileCode, FileText, BookOpen, Layers, Clapperboard, NotebookText } from "lucide-react";
import type { CanvasNodeContentProps, CanvasNodeDefinition } from "@infinite-canvas/plugin-sdk";
import { formatOf, formats, type Format } from "./format";
import { isProfessionalView } from "./professional";
import { RendererPanel } from "./panel";
import { HtmlEditor, HtmlPreview } from "./html";
import { MarkdownEditor, MarkdownPreview } from "./markdown";
import { EmptyHint, SvgEditor, SvgPreview } from "./svg";

function FormatTabs({ ctx, format }: CanvasNodeContentProps & { format: Format }) {
    return (
        <div role="tablist" aria-label="内容格式" style={{ display: "inline-flex", gap: 2, padding: 2, borderRadius: 8, background: ctx.theme.toolbar.itemHover }} onMouseDown={(e) => e.stopPropagation()}>
            {(Object.keys(formats) as Format[]).map((key) => (
                <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={key === format}
                    onClick={() => void ctx.updateMetadata({ format: key }).catch((error) => { if (!ctx.scope.signal.aborted) console.error("[multi-format-renderer] switch format", error); })}
                    style={{ padding: "2px 12px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12, lineHeight: "20px", background: key === format ? ctx.theme.toolbar.panel : "transparent", color: key === format ? ctx.theme.node.text : ctx.theme.node.placeholder, boxShadow: key === format ? "0 1px 2px rgba(0,0,0,.18)" : "none" }}
                >
                    {formats[key]}
                </button>
            ))}
        </div>
    );
}

function DocumentContent({ ctx }: CanvasNodeContentProps) {
    const format = formatOf(ctx.node);
    const content = (ctx.node.metadata?.content as string | undefined) || "";
    if (ctx.node.metadata?.status === "loading") return <p role="status">正在生成…</p>;
    if (ctx.node.metadata?.status === "error") return <p>内容未生成，请重试。</p>;
    if (ctx.node.metadata?.editing && !ctx.node.metadata?.war170Projection && !(ctx.node.metadata?.businessProjection && ctx.node.metadata?.businessProjection!=="source:S") && ctx.node.metadata?.war170SourceRef!=="S@1") {
        const editor = format === "html" ? <HtmlEditor ctx={ctx} value={content} /> : format === "markdown" ? <MarkdownEditor ctx={ctx} /> : <SvgEditor ctx={ctx} />;
        return (
            <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%", overflow: "hidden", borderRadius: 16, background: ctx.theme.node.fill, border: `1px solid ${ctx.theme.node.stroke}`, boxSizing: "border-box" }}>
                <div style={{ flex: "0 0 auto", padding: "8px 10px", borderBottom: `1px solid ${ctx.theme.node.stroke}` }}><FormatTabs ctx={ctx} format={format} /></div>
                <div style={{ flex: "1 1 auto", minHeight: 0 }}>{editor}</div>
            </div>
        );
    }
    if (!content && format !== "svg") return <EmptyHint ctx={ctx} />;
    const m=ctx.node.metadata;
    const kind=m?.war170ScriptRole==="source"?"source":m?.scriptObjectKind==="overall"?"overall":m?.scriptObjectKind==="chapter"?"chapter":m?.scriptObjectKind==="scene"?"scene":typeof m?.businessProjection==="string"&&m.businessProjection.startsWith("document:")?"document":undefined;
    const types={source:{name:"原文",color:"#64748b",Icon:FileText},overall:{name:"总览",color:"#8b5cf6",Icon:BookOpen},chapter:{name:"章节",color:"#2563eb",Icon:Layers},scene:{name:"场次",color:"#059669",Icon:Clapperboard},document:{name:"文档",color:"#d97706",Icon:NotebookText}} as const;
    if(kind&&format==="markdown"){
        const {name,color,Icon}=types[kind],ref=kind==="chapter"||kind==="scene"?String(m?.war170Projection??""):String(m?.projectionVersion??"");
        return <div className="cnv-business-card" data-business-kind={kind} style={{display:"flex",flexDirection:"column",width:"100%",height:"100%",minHeight:0}}>
            <div style={{display:"flex",alignItems:"center",gap:8,flex:"0 0 auto",padding:"9px 14px",borderBottom:"1px solid "+color+"60",background:color+"19",color:ctx.theme.node.text,fontSize:14,fontWeight:700}}>
                <Icon size={18} style={{color,flexShrink:0}}/><span>{name}</span><span style={{fontSize:12,fontWeight:500,opacity:.75,marginLeft:"auto"}}>{ref}</span>
            </div>
            <div style={{flex:"1 1 auto",minHeight:0,overflow:"hidden"}}><MarkdownPreview ctx={ctx}/></div>
        </div>;
    }
    return format === "html" ? <HtmlPreview ctx={ctx} /> : format === "markdown" ? <MarkdownPreview ctx={ctx} /> : <SvgPreview ctx={ctx} />;
}

export const renderer: CanvasNodeDefinition = {
    type: "multi-format-renderer:document",
    title: "内容渲染",
    icon: <FileCode />,
    description: "HTML、Markdown 或 SVG",
    defaultSize: { width: 380, height: 320 },
    defaultMetadata: { content: "", format: "markdown" },
    minimapColor: "#6366f1",
    // 单击节点即打开下方对话框，用文本模型生成当前格式的内容
    autoOpenPanel: true,
    hidePanel: isProfessionalView,
    Panel: RendererPanel,
    // SVG 背景与边框透明,矢量图直接融入画布
    appearance: (node) => formatOf(node) === "svg" ? { background: "transparent", border: "none", bottomGradient: false } : { background: "fill", border: "normal", bottomGradient: true },
    // 宿主统一提供「交互 ⇄ 移动」开关;编辑态强制可交互并隐藏该开关
    interactionToggle: true,
    forceInteractive: (node) => Boolean(node.metadata?.editing),
    Content: DocumentContent,
};
