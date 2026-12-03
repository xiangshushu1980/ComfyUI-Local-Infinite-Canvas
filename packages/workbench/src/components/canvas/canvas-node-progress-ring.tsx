import { useId } from "react";
import { useStore } from "zustand";
import type { CanvasNodeData } from "@infinite-canvas/shared/canvas/schema/canvas";
import type { CanvasSession } from "@workbench/lib/canvas/canvas-session";
import { canvasThemes } from "@workbench/lib/canvas-theme";
import { useThemeStore } from "@workbench/stores/use-theme-store";
import { localTaskProgress } from "@workbench/stores/canvas/local-task-progress";

const phases = {
    validating: "正在校验工作流", submitting: "正在提交", accepted: "已接纳 · 等待执行",
    queued: "ComfyUI 排队中", loading: "正在执行 · 加载或处理", sampling: "正在采样",
    downloading: "正在下载成品", applying: "正在回填成品", completed: "生成完成",
    failed: "生成失败", paused: "等待已暂停 · 可查询原任务", recovering: "正在核对原任务 · 进度未知",
};

export function CanvasNodeProgressRing({ node, session }: { node: CanvasNodeData; session: CanvasSession }) {
    const progress = useStore(localTaskProgress(session), state => state[node.id]?.progress);
    const mode = useThemeStore(state => state.theme);
    const id = useId();
    const binding = node.metadata?.tasks?.find(task => task.local);
    const phase = binding?.waitingStopped ? "paused" : progress?.phase ?? (binding ? "recovering" : undefined);
    if (!phase || (phase === "failed" || phase === "completed") && !node.metadata?.localWorkflow?.enabled) return null;

    const sampled = phase === "sampling" && progress && "sampled" in progress ? progress.sampled : undefined;
    const message = phases[phase];
    const complete = phase === "completed";
    const inactive = phase === "paused" || phase === "failed";
    const fillLength = complete ? 100 : sampled ? 100 * sampled.step / sampled.total : 100;
    const width = node.width + 4;
    const height = node.height + 4;
    const path = roundedRectPath(width, height, 26, 1.4);
    const palette = mode === "dark" ? ["#8cefff", "#6edcff", "#4aa3ff"] : ["#0b6fd6", "#2f9bff", "#7dd3fc"];
    const glow = mode === "dark" ? "#38d6ff" : "#2f9bff";
    const color = inactive ? phase === "failed" ? "var(--destructive)" : canvasThemes[mode].node.muted : `url(#${id})`;
    return <div data-local-phase={phase} className={`pointer-events-none absolute -inset-0.5 z-[58] ${complete ? "motion-safe:animate-[canvas-local-ring-fade_1.45s_ease_forwards] motion-reduce:opacity-0" : ""}`}>
        <svg width={width} height={height} aria-hidden className="overflow-visible">
            <defs><linearGradient id={id} x2="100%" y2="100%">{palette.map((value, index) =>
                <stop key={value} offset={index * 50 + "%"} stopColor={value} />)}</linearGradient></defs>
            <path d={path} fill="none" stroke={canvasThemes[mode].node.stroke} strokeWidth={1.1} opacity={0.5} />
            <g className={!sampled && !complete && !inactive ? "motion-safe:animate-pulse" : undefined}>
                {!inactive && <path d={path} pathLength={100} fill="none" stroke={glow} strokeWidth={6}
                    strokeDasharray={`${fillLength} 100`} opacity={0.45} style={{ filter: "blur(4px)" }} />}
                <path d={path} pathLength={100} fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round"
                    strokeDasharray={`${fillLength} 100`} className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-300" />
            </g>
        </svg>
        <span role={sampled ? "progressbar" : "status"} aria-label={message} aria-valuemin={sampled ? 0 : undefined}
            aria-valuemax={sampled?.total} aria-valuenow={sampled?.step}
            className="absolute bottom-1 left-1/2 max-w-[95%] -translate-x-1/2 truncate rounded px-1.5 py-0.5 text-xs"
            style={{ color: canvasThemes[mode].node.text, background: canvasThemes[mode].node.panel }}>
            {message}{sampled ? ` · ${sampled.step} / ${sampled.total}` : ""}
        </span>
        <style>{`@keyframes canvas-local-ring-fade { 0%, 55% { opacity: 1 } 100% { opacity: 0 } }`}</style>
    </div>;
}

function roundedRectPath(width: number, height: number, radius: number, strokeWidth: number) {
    const inset = strokeWidth / 2;
    const left = inset;
    const top = inset;
    const right = width - inset;
    const bottom = height - inset;
    const r = Math.min(radius, (right - left) / 2, (bottom - top) / 2);
    return [
        `M ${left + r} ${top}`,
        `H ${right - r}`,
        `A ${r} ${r} 0 0 1 ${right} ${top + r}`,
        `V ${bottom - r}`,
        `A ${r} ${r} 0 0 1 ${right - r} ${bottom}`,
        `H ${left + r}`,
        `A ${r} ${r} 0 0 1 ${left} ${bottom - r}`,
        `V ${top + r}`,
        `A ${r} ${r} 0 0 1 ${left + r} ${top}`,
        "Z",
    ].join(" ");
}
