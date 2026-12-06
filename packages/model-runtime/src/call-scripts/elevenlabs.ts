import type { CallScript } from "@infinite-canvas/shared/models";
import { createCallScriptSource } from "./template.js";

export const elevenlabsScripts: CallScript[] = [{
    id: "elevenlabs-tts",
    name: "ElevenLabs TTS",
    description: "ElevenLabs text-to-speech; voice ID, audio tags and speed",
    capability: "audio",
    source: createCallScriptSource("audio", String.raw`const { model, prompt, options, apiKey, utils } = params;
const voice = String(options.voice || "");
if (!/^[A-Za-z0-9_-]{10,100}$/.test(voice)) throw new Error("Select an ElevenLabs voice first");
const expressive = model === "eleven_v4" || model === "eleven_v3";
const direction = String(options.instructions || "").trim();
const text = expressive && direction ? "[" + direction.replace(/^\[|\]$/g, "") + "] " + prompt : prompt;
const speed = Math.min(1.2, Math.max(0.7, Number(options.speed) || 1));
const stability = Number(options.stability);
const voice_settings = expressive ? {} : { speed };
if (Number.isFinite(stability) && String(options.stability).trim()) voice_settings.stability = model === "eleven_v3" ? Math.round(Math.max(0, Math.min(1, stability)) * 2) / 2 : Math.max(0, Math.min(1, stability));
return await utils.request({
    method: "POST",
    url: "/v1/text-to-speech/" + encodeURIComponent(voice) + "?output_format=mp3_44100_128",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    data: { text, model_id: model, voice_settings },
    responseType: "blob"
});`),
}];
