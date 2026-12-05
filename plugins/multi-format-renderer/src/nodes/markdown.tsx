import { saveSource } from "./save-source";
// Markdown 格式:编辑与渲染 Markdown。marked 随 npm 包一起构建。
// 防闪烁:解析结果按源码模块级缓存,且只在 HTML 真正变化时写入 DOM——
//   画布任何重渲染都不会重新解析或重载 Markdown 里的图片。
import { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { isProfessionalView, professionalBody } from "./professional";
import type { CanvasNodeContentProps, ReadonlyCanvasNode } from "@infinite-canvas/plugin-sdk";

type Marked = { parse: (src: string) => string };

// 链接在新窗口打开，避免点击后离开工作台。
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") { node.setAttribute("target", "_blank"); node.setAttribute("rel", "noopener noreferrer"); }
});

let marked: Marked | undefined; // 加载完成后的 marked 实例,模块级缓存,后续同步渲染
let markedPromise: Promise<Marked> | undefined;
function loadMarked(): Promise<Marked> {
    if (marked) return Promise.resolve(marked);
    if (!markedPromise) markedPromise = import("marked").then((mod) => (marked = { parse: (src) => DOMPurify.sanitize(mod.marked.parse(src, { async: false }), { FORBID_TAGS: ["style", "link", "meta", "base", "form"], FORBID_ATTR: ["style"] }) }));
    return markedPromise;
}

// 解析结果按源码缓存(模块级):同一段 Markdown 只解析一次,重复渲染/重挂载都命中缓存,
// 返回的是同一个字符串引用,配合下方「值不变不写 DOM」彻底避免图片被重新请求。
const htmlCache = new Map<string, string>();
type SemanticTerm={kind:"person"|"location"|"time"|"event"|"label"|"fact"|"inference"|"unknown";text:string};
const semanticLabels:SemanticTerm[]=[
 {kind:"person",text:"人物："},{kind:"location",text:"地点："},{kind:"time",text:"时间："},{kind:"time",text:"时长："},
 {kind:"event",text:"关键事件"},{kind:"event",text:"事件与因果"},{kind:"event",text:"事件："},{kind:"event",text:"转折："},
 {kind:"fact",text:"事实"},{kind:"inference",text:"推断"},{kind:"unknown",text:"未知"},{kind:"unknown",text:"缺口"},
 {kind:"label",text:"目标与冲突"},{kind:"label",text:"进入："},{kind:"label",text:"离开："},{kind:"label",text:"承接："},{kind:"label",text:"场次："},{kind:"label",text:"章节功能"}
];
function applySemanticStyle(html:string,terms:SemanticTerm[]){
    if(!terms.length)return html;
    const map=new Map(terms.filter(t=>typeof t.text==="string"&&t.text.trim()&&t.text.length<=100&&["person","location","time","event","label","fact","inference","unknown"].includes(t.kind)).map(t=>[t.text,t.kind]));
    const sorted=[...map.keys()].sort((a,b)=>b.length-a.length);
    if(!sorted.length)return html;
    const escaped=sorted.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
    const pattern=new RegExp(escaped.join("|"),"g");
    const template=document.createElement("template");template.innerHTML=html;
    const walker=document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT);
    const texts:Text[]=[];while(walker.nextNode())texts.push(walker.currentNode as Text);
    for(const node of texts){
        if(node.parentElement?.closest("pre,code,script,style,a"))continue;
        const source=node.data,matches=[...source.matchAll(pattern)];if(!matches.length)continue;
        const fragment=document.createDocumentFragment();let offset=0;
        for(const match of matches){
            const at=match.index??0,word=match[0];
            fragment.append(document.createTextNode(source.slice(offset,at)));
            const span=document.createElement("span");span.className="cnv-semantic cnv-semantic-"+map.get(word);span.textContent=word;
            fragment.append(span);offset=at+word.length;
        }
        fragment.append(document.createTextNode(source.slice(offset)));node.replaceWith(fragment);
    }
    return template.innerHTML;
}
function renderMarkdown(source: string,terms:SemanticTerm[]=[]): string {
    if (!marked) return "";
    const key = JSON.stringify([source,terms]);
    let out = htmlCache.get(key);
    if (out === undefined) {
        out = applySemanticStyle(marked.parse(source),terms);
        htmlCache.set(key, out);
    }
    return out;
}

// 预览态:用 ref 手动写 innerHTML,且仅在 html 真正变化时写入。
// 这样宿主的任何重渲染(点击、移动视角、选中态变化等)都不会触碰已渲染的 DOM,图片不会重新加载。
export function MarkdownPreview({ ctx, sourceOverride, omitTitle }: CanvasNodeContentProps & {sourceOverride?:string;omitTitle?:boolean}) {
    return <MarkdownReadOnly node={ctx.node} color={ctx.theme.node.text} sourceOverride={sourceOverride} omitTitle={omitTitle}/>;
}
/** Shared read-only body for the canvas card and explicit toolbar detail. */
export function MarkdownReadOnly({node,color,sourceOverride,omitTitle}:{node:ReadonlyCanvasNode;color:string;sourceOverride?:string;omitTitle?:boolean}) {
    const [, force] = useState(0);
    const ref = useRef<HTMLDivElement>(null);
    const lastHtml = useRef<string | null>(null);

    // marked 未就绪时按需加载,加载完触发一次重渲染填充内容
    useEffect(() => {
        if (marked) return;
        let alive = true;
        loadMarked().then(() => alive && force((n) => n + 1));
        return () => {
            alive = false;
        };
    }, []);

    const source = sourceOverride ?? ((node.metadata?.content as string | undefined) || "");
    const managed=isProfessionalView(node);
    const raw=node.metadata?.scriptSemanticTerms;
    const terms=managed?[...semanticLabels,...(Array.isArray(raw)?raw.filter(t=>t&&typeof t==="object"&&typeof t.text==="string"&&typeof t.kind==="string") as SemanticTerm[]:[])]:[];
    const html = renderMarkdown(omitTitle?professionalBody(node,source):source,terms);

    useEffect(() => {
        const el = ref.current;
        if (!el || lastHtml.current === html) return; // 内容没变:不动 DOM,已加载的图片保持原样
        el.innerHTML = html;
        lastHtml.current = html;
    }, [html]);

    return <div ref={ref} className={"cnv-md"+(managed?" cnv-md-business":"")} data-canvas-no-zoom onWheel={(e) => e.stopPropagation()} style={{ height: "100%", width: "100%", color }} />;
}

export function MarkdownEditor({ ctx }: CanvasNodeContentProps) {
    const value = (ctx.node.metadata?.content as string | undefined) || "";
    return (
        <textarea
            autoFocus
            value={value}
            placeholder="# 输入 Markdown"
            onChange={(event) => saveSource(ctx, event.currentTarget)}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            style={{ height: "100%", width: "100%", resize: "none", background: "transparent", boxSizing: "border-box", padding: 16, fontFamily: "monospace", fontSize: 14, outline: "none", border: "none", color: ctx.theme.node.text }}
        />
    );
}
