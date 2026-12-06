import type { CallScript } from "@infinite-canvas/shared/models";
import { createCallScriptSource } from "./template.js";

export const elevenlabsScripts: CallScript[] = [{
    id: "elevenlabs-tts",
    name: "ElevenLabs TTS",
    description: "ElevenLabs text-to-speech; voice ID, audio tags and speed",
    capability: "audio",
    source: createCallScriptSource("audio", String.raw`const { model, prompt, options, apiKey, utils } = params;
const voice = String(options.voice || "");
const validVoice = id => typeof id === "string" && /^[A-Za-z0-9_-]{10,100}$/.test(id);
const expressive = model === "eleven_v4" || model === "eleven_v3";
const direction = String(options.instructions || "").trim();
const text = expressive && direction ? "[" + direction.replace(/^\[|\]$/g, "") + "] " + prompt : prompt;
const speed = Math.min(1.2, Math.max(0.7, Number(options.speed) || 1));
const stability = Number(options.stability);
const voice_settings = expressive ? {} : { speed };
if (Number.isFinite(stability) && String(options.stability).trim()) voice_settings.stability = model === "eleven_v3" ? Math.round(Math.max(0, Math.min(1, stability)) * 2) / 2 : Math.max(0, Math.min(1, stability));
const dialogue = expressive && Boolean(options.dialogueSpeakers);
if (dialogue || model === "eleven_v4") {
    let inputs;
    if (dialogue) {
        const speakers = JSON.parse(options.dialogueSpeakers);
        if (!Array.isArray(speakers) || speakers.length < 2 || speakers.length > 10 || !speakers.every(validVoice)) throw new Error("请为每个说话人选择音色");
        inputs = [];
        for (const line of prompt.split(/\r?\n/)) {
            if (!line.trim()) continue;
            const match = line.match(/^\s*([A-Ja-j])\s*[:：]\s*(.+)$/);
            if (!match) throw new Error("对白每行须以 A: 或 B: 等说话人开头");
            const id = speakers[match[1].toUpperCase().charCodeAt(0)-65];
            if (!id) throw new Error("对白引用了未配置的说话人");
            inputs.push({ text: match[2].trim(), voice_id: id });
        }
        if (!inputs.length) throw new Error("请输入对白");
        if (new Set(inputs.map(i => i.voice_id)).size < 2) throw new Error("多角色对白至少需要两个不同的音色");
    } else {
        if (!validVoice(voice)) throw new Error("请先选择 ElevenLabs 音色");
        inputs = [{ text, voice_id: voice }];
    }
    return await utils.request({
        method: "POST", url: "/v1/text-to-dialogue?output_format=mp3_44100_128",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        data: { inputs, model_id: model, settings: { ...(voice_settings.stability === undefined ? {} : { stability: voice_settings.stability }) } },
        responseType: "blob"
    });
}
if (!validVoice(voice)) throw new Error("请先选择 ElevenLabs 音色");
return await utils.request({
    method: "POST",
    url: "/v1/text-to-speech/" + encodeURIComponent(voice) + "?output_format=mp3_44100_128",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    data: { text, model_id: model, voice_settings },
    responseType: "blob"
});`),
}];
