import { useState } from "react";
import { channelWrites } from "@workbench/stores/use-config-store";

type Preview = { id: string; audio: string; mime: string };
export function ElevenLabsVoiceDesign({ groupId, onSaved }: { groupId: string; onSaved: (id: string) => void }) {
    const [description, setDescription] = useState("");
    const [sample, setSample] = useState("");
    const [model, setModel] = useState("eleven_ttv_v3");
    const [name, setName] = useState("");
    const [previews, setPreviews] = useState<Preview[]>([]);
    const [usedDescription, setUsedDescription] = useState("");
    const [selected, setSelected] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [previewText, setPreviewText] = useState("");
    const request = async (body: object) => {
        await channelWrites.flush();
        const response = await fetch("/api/channels/elevenlabs/design", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ groupId, ...body }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "音色设计失败");
        return result;
    };
    const run = async () => {
        setBusy(true); setMessage(""); setPreviews([]); setSelected("");
        try {
            const desc = description.trim();
            const result = await request({ action: "preview", description: desc, model, ...(sample.trim() ? { text: sample.trim() } : {}) });
            setPreviews(result.previews || []); setUsedDescription(desc); setPreviewText(result.text || "");
            if (!result.previews?.length) setMessage("未获得音色预览");
        } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
        finally { setBusy(false); }
    };
    const save = async () => {
        setBusy(true); setMessage("");
        try {
            const result = await request({ action: "save", description: usedDescription, name: name.trim(), generatedId: selected });
            if (!result.voice?.id) throw new Error("未返回新音色 ID");
            onSaved(result.voice.id); setPreviews([]); setSelected(""); setMessage("已保存音色：" + result.voice.name);
        } catch (e) { setMessage(e instanceof Error ? e.message : String(e)); }
        finally { setBusy(false); }
    };
    const valid = description.trim().length >= 20 && description.trim().length <= 1000 && (!sample.trim() || (sample.trim().length >= 100 && sample.trim().length <= 1000));
    const field = "w-full rounded-lg border bg-transparent px-2 py-1.5 text-sm";
    return <details className="rounded-lg border p-2">
        <summary className="cursor-pointer text-sm font-medium">设计新音色 · Voice Design</summary>
        <div className="mt-3 space-y-2">
            <label className="block text-xs">音色描述（20–1000 字符）<textarea className={field} rows={3} value={description} disabled={busy} maxLength={1000} onChange={e => setDescription(e.target.value)} placeholder="例如：中年男性，普通话，低沉略带沙哑，克制而温暖，适合电影旁白。" /></label>
            <label className="block text-xs">试听文本（可选；100–1000 字符，留空自动生成）<textarea className={field} rows={3} value={sample} disabled={busy} maxLength={1000} onChange={e => setSample(e.target.value)} /></label>
            <select aria-label="音色设计模型" className={field} value={model} onChange={e => setModel(e.target.value)} disabled={busy}><option value="eleven_ttv_v3">Voice Design v3</option><option value="eleven_multilingual_ttv_v2">Voice Design v2</option></select>
            <button type="button" className="w-full rounded-md border p-2 text-sm disabled:opacity-40" disabled={!valid || busy} onClick={() => void run()}>{busy ? "处理中…" : "生成候选音色（消耗额度）"}</button>
            {message && <p role="status" className="text-xs break-words">{message}</p>}
            {previews.length > 0 && <>
                <p className="text-xs opacity-70">先试听，再保存一个候选；关闭设置前请完成选择。</p>
                {previewText && <details className="text-xs"><summary>试听文本</summary>{previewText}</details>}
                {previews.map((p,i) => <div key={p.id} className="space-y-1"><label className="flex gap-2 text-sm"><input type="radio" name={"voice-preview-" + groupId} checked={selected===p.id} disabled={busy} onChange={() => setSelected(p.id)} />候选 {i+1}</label><audio controls preload="none" className="w-full h-9" src={"data:" + (p.mime === "audio/mpeg" || p.mime === "audio/mp3" ? p.mime : "audio/mpeg") + ";base64," + p.audio} /></div>)}
                <input className={field} aria-label="新音色名称" placeholder="新音色名称" value={name} maxLength={100} disabled={busy} onChange={e => setName(e.target.value)} />
                <button type="button" className="w-full rounded-md border p-2 text-sm disabled:opacity-40" disabled={!selected || !name.trim() || busy} onClick={() => void save()}>保存选中音色</button>
            </>}
        </div>
    </details>;
}
