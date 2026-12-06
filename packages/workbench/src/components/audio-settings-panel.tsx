import { ElevenLabsVoiceDesign } from "./elevenlabs-voice-design";
import { useEffect, useState, type ReactNode } from "react";

import { normalizeAudioFormatValue, normalizeAudioSpeedValue, normalizeAudioVoiceValue } from "@workbench/lib/audio-generation";
import { normalizeGenerationOptions, visibleOptions } from "@workbench/lib/generation-options";
import { type CanvasTheme } from "@workbench/lib/canvas-theme";
import { findGroupModel, channelWrites, type AiConfig } from "@workbench/stores/use-config-store";

type AudioSettingKey = "audioVoice" | "audioFormat" | "audioSpeed" | "audioInstructions" | "audioStability" | "audioDialogueSpeakers";

type AudioSettingsPanelProps = {
    config: AiConfig;
    onConfigChange: (key: AudioSettingKey, value: string) => void;
    theme: CanvasTheme;
    showTitle?: boolean;
    className?: string;
};

export function AudioSettingsPanel({ config, onConfigChange, theme, showTitle = true, className = "w-[320px] space-y-4 rounded-2xl px-1 py-0.5" }: AudioSettingsPanelProps) {
    const target = findGroupModel(config, config.model || config.audioModel);
    if (target?.model?.scriptId === "elevenlabs-tts") return <ElevenLabsSettings config={config} onConfigChange={onConfigChange} theme={theme} groupId={target.group.id} model={target.model.name} className={className} />;
    return <DefaultAudioSettings config={config} onConfigChange={onConfigChange} theme={theme} showTitle={showTitle} className={className} />;
}

function DefaultAudioSettings({ config, onConfigChange, theme, showTitle, className }: AudioSettingsPanelProps) {
    const voice = normalizeAudioVoiceValue(config.audioVoice);
    const format = normalizeAudioFormatValue(config.audioFormat);
    const speed = normalizeAudioSpeedValue(config.audioSpeed);
    const options = normalizeGenerationOptions(config.generationOptions);
    const voiceList = visibleOptions(options.audioVoice.filter((option) => option.enabled), voice);
    const formatList = visibleOptions(options.audioFormat.filter((option) => option.enabled), format);
    const speedList = visibleOptions(options.audioSpeed.filter((option) => option.enabled), speed);

    return (
        <div className={className} style={{ color: theme.node.text }} onMouseDown={(event) => event.stopPropagation()}>
            {showTitle ? <div className="text-lg font-semibold">音频设置</div> : null}
            <SettingGroup title="声音" color={theme.node.muted}>
                <div className="grid grid-cols-3 gap-2.5">
                    {voiceList.map((item) => (
                        <OptionPill key={item.value} selected={voice === item.value} theme={theme} onClick={() => onConfigChange("audioVoice", item.value)}>
                            {item.label}
                        </OptionPill>
                    ))}
                </div>
            </SettingGroup>
            <SettingGroup title="格式" color={theme.node.muted}>
                <div className="grid grid-cols-3 gap-2.5">
                    {formatList.map((item) => (
                        <OptionPill key={item.value} selected={format === item.value} theme={theme} onClick={() => onConfigChange("audioFormat", item.value)}>
                            {item.label}
                        </OptionPill>
                    ))}
                </div>
            </SettingGroup>
            <SettingGroup title="语速" color={theme.node.muted}>
                <div className="grid grid-cols-4 gap-2.5">
                    {speedList.map((item) => (
                        <OptionPill key={item.value} selected={speed === item.value} theme={theme} onClick={() => onConfigChange("audioSpeed", item.value)}>
                            {item.label}
                        </OptionPill>
                    ))}
                </div>
                <input
                    type="number"
                    min={0.25}
                    max={4}
                    step={0.05}
                    className="h-9 w-full rounded-full border bg-transparent px-3 text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    style={{ borderColor: theme.node.stroke, color: theme.node.text, WebkitTextFillColor: theme.node.text }}
                    value={config.audioSpeed || "1"}
                    onChange={(event) => onConfigChange("audioSpeed", event.target.value)}
                    onBlur={(event) => onConfigChange("audioSpeed", normalizeAudioSpeedValue(event.target.value))}
                    onMouseDown={(event) => event.stopPropagation()}
                />
            </SettingGroup>
            <SettingGroup title="声音指令" color={theme.node.muted}>
                <textarea
                    value={config.audioInstructions || ""}
                    placeholder="例如：自然、温暖、适合旁白。"
                    className="thin-scrollbar h-20 w-full resize-none rounded-xl border bg-transparent px-3 py-2 text-sm leading-5 outline-none"
                    style={{ borderColor: theme.node.stroke, color: theme.node.text }}
                    onChange={(event) => onConfigChange("audioInstructions", event.target.value)}
                    onMouseDown={(event) => event.stopPropagation()}
                />
            </SettingGroup>
        </div>
    );
}

function OptionPill({ selected, theme, onClick, children }: { selected: boolean; theme: CanvasTheme; onClick: () => void; children: ReactNode }) {
    return (
        <button type="button" className="h-9 cursor-pointer rounded-full border px-2 text-sm transition hover:opacity-80" style={{ background: "transparent", borderColor: selected ? theme.node.text : theme.node.stroke, color: theme.node.text }} onMouseDown={(event) => event.stopPropagation()} onClick={onClick}>
            {children}
        </button>
    );
}

function SettingGroup({ title, color, children }: { title: string; color: string; children: ReactNode }) {
    return (
        <div className="space-y-2.5">
            <div className="text-xs font-medium" style={{ color }}>
                {title}
            </div>
            {children}
        </div>
    );
}

type ElevenVoice = { id: string; name: string; preview?: string; description?: string };
const voiceCache = new Map<string, ElevenVoice[]>();
function ElevenLabsSettings({ config, onConfigChange, theme, groupId, model, className }: AudioSettingsPanelProps & { groupId: string; model: string }) {
    const [voices, setVoices] = useState<ElevenVoice[]>([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        const cached = voiceCache.get(groupId);
        setVoices(cached || []); setError("");
        if (cached && !refresh) return () => controller.abort();
        setLoading(true);
        void channelWrites.flush().then(async () => {
            const response = await fetch("/api/channels/elevenlabs/voices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ groupId }), signal: controller.signal });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "音色读取失败");
            if (!controller.signal.aborted) { voiceCache.set(groupId, data.voices); setVoices(data.voices); }
        }).catch(e => { if (!controller.signal.aborted) setError(String(e.message || e)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [groupId, refresh]);
    const selected = voices.find(v => v.id === config.audioVoice);
    const expressive = model === "eleven_v4" || model === "eleven_v3";
    const dialogue = expressive && Boolean(config.audioDialogueSpeakers);
    let speakers: string[] = ["", ""];
    if (dialogue) {
        try { const parsed = JSON.parse(config.audioDialogueSpeakers!); if (Array.isArray(parsed) && parsed.length >= 2 && parsed.length <= 10 && parsed.every(s => typeof s === "string")) speakers = parsed; } catch { /* repair via selector */ }
    }
    const changeSpeakers = (next: string[]) => onConfigChange("audioDialogueSpeakers", JSON.stringify(next));
    return <div className={className} style={{ color: theme.node.text }}>
        <div className="flex items-center justify-between"><span className="font-semibold">ElevenLabs 音色</span><button type="button" onClick={() => setRefresh(n => n + 1)} disabled={loading} className="text-xs underline">{loading ? "读取中…" : "刷新"}</button></div>
        {error && <div className="text-xs text-red-500">{error}</div>}
        {expressive && <div className="flex gap-2">
            <OptionPill selected={!dialogue} theme={theme} onClick={() => onConfigChange("audioDialogueSpeakers", "")}>单人语音</OptionPill>
            <OptionPill selected={dialogue} theme={theme} onClick={() => { if (!dialogue) changeSpeakers([selected?.id || "", ""]); }}>多人对白</OptionPill>
        </div>}
        {dialogue ? <SettingGroup title="说话人" color={theme.node.muted}>
            {speakers.map((id, i) => <div key={i} className="flex items-center gap-2"><span className="w-5 text-sm font-medium">{String.fromCharCode(65+i)}</span><select aria-label={"说话人 " + String.fromCharCode(65+i)} className="min-w-0 flex-1 rounded-lg border bg-transparent p-2 text-sm" value={id} onChange={e => changeSpeakers(speakers.map((v,j) => i === j ? e.target.value : v))}><option value="">选择音色</option>{voices.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select>{i === speakers.length-1 && i >= 2 && <button type="button" className="text-xs underline" onClick={() => changeSpeakers(speakers.slice(0,-1))}>移除</button>}</div>)}
            {speakers.length < 10 && <button type="button" className="text-xs underline" onClick={() => changeSpeakers([...speakers, ""])}>+ 说话人</button>}
            <p className="text-xs opacity-75">在节点对白文本中逐行输入，如 A: [whispers] 你来了。<br/>B: [sadly] 我来晚了。<br/>建议每次不超过 2000 字符。</p>
        </SettingGroup> : <>
        <select aria-label="ElevenLabs 音色" className="w-full rounded-lg border bg-transparent p-2 text-sm" value={selected?.id || ""} onChange={e => { onConfigChange("audioVoice", e.target.value); }}>
            <option value="" disabled>选择账户音色</option>
            {voices.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
        {selected?.description && <p className="text-xs opacity-70">{selected.description}</p>}
        {selected?.preview && <audio controls preload="none" src={selected.preview} className="w-full h-9" />}
        </>}
        <ElevenLabsVoiceDesign key={groupId} groupId={groupId} onSaved={id => { voiceCache.delete(groupId); setRefresh(n => n + 1); if (!dialogue) onConfigChange("audioVoice", id); }} />
        <SettingGroup title="稳定性 · MP3" color={theme.node.muted}>
            <div className="flex gap-1.5">{[["表现力","0"],["自然","0.5"],["稳定","1"]].map(([label, value]) => <OptionPill key={value} selected={(config.audioStability ?? "0.5") === value} theme={theme} onClick={() => onConfigChange("audioStability", value)}>{label}</OptionPill>)}</div>
        </SettingGroup>
        {!expressive && <SettingGroup title="语速 · MP3" color={theme.node.muted}>
            <input aria-label="语速" type="range" min={0.7} max={1.2} step={0.05} value={Math.min(1.2, Math.max(0.7, Number(config.audioSpeed) || 1))} onChange={e => onConfigChange("audioSpeed", e.target.value)} className="w-full" />
            <span className="text-xs">{Math.min(1.2, Math.max(0.7, Number(config.audioSpeed) || 1))}×</span>
        </SettingGroup>}
        {expressive && !dialogue && <SettingGroup title="表演标签（置于对白开头）" color={theme.node.muted}>
            <div className="flex flex-wrap gap-1.5">{[["自然",""],["悲伤","sadly"],["愤怒","angrily"],["紧张","nervously"],["低语","whispers"],["叹息","sighs"],["笑声","laughs"]].map(([label, tag]) => <OptionPill key={label} selected={config.audioInstructions === tag} theme={theme} onClick={() => onConfigChange("audioInstructions", tag)}>{label}</OptionPill>)}</div>
            <input aria-label="表演标签" placeholder="例如：sadly" value={config.audioInstructions || ""} onChange={e => onConfigChange("audioInstructions", e.target.value)} className="w-full rounded-lg border bg-transparent p-2 text-sm" />
            <p className="text-xs opacity-70">也可在对白中直接插入 [whispers] 等标签。</p>
        </SettingGroup>}
    </div>;
}
