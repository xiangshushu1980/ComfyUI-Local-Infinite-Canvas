import { network } from "@workbench/services/network/runtime";
import { H3_PROMPT_SOURCE_ID, type PromptSource } from "./prompt-source-presets";

export type RawPrompt = {
    id: string;
    title: string;
    prompt: string;
    description: string;
    coverUrl: string;
    referenceImageUrls: string[];
    tags: string[];
    preview: string;
    createdAt: string;
    updatedAt: string;
    author?: string;
    sourceUrl?: string;
    imageMode?: string;
    imageModel?: string;
    imageSize?: string;
    imageCount?: number;
    videoUrl?: string;
    videoMode?: string;
};

type RunOptions = { signal?: AbortSignal };

async function fetchSource(source: PromptSource, options?: RunOptions) {
    const response = await fetch(network.url(source.url), { cache: "no-store", signal: options?.signal });
    if (!response.ok) throw new Error(`请求失败（${response.status}）`);
    return response.json();
}

export async function runPromptSource(source: PromptSource, options?: RunOptions): Promise<RawPrompt[]> {
    if (!source.url.trim()) throw new Error("JSON URL 不能为空");
    let data: unknown;
    try {
        data = await fetchSource(source, options);
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        throw new Error(`「${source.name}」拉取失败：${error instanceof Error ? error.message : String(error)}`);
    }

    const items = parseJsonSource(data, source);
    if (source.builtIn && !items.length) throw new Error(`「${source.name}」未解析到有效提示词`);
    return items;
}

function parseJsonSource(data: unknown, source: PromptSource) {
    if (!Array.isArray(data)) throw new Error(`「${source.name}」格式错误：根节点必须是数组`);
    return normalizeItems(source.id === H3_PROMPT_SOURCE_ID ? selectH3SourceCases(data, source.homepage) : data, source);
}

/** Upstream editor picks only, with published original text and source attribution.
 * An editor pick is not a claim of local reproduction or MiniMax endorsement. */
export function selectH3SourceCases(values: unknown[], homepage: string) {
    return values.flatMap(value => {
        const c = asRecord(value), pick = asRecord(c.featured);
        const official = c.promptProvenance === "official-verbatim" && c.sourceType === "official" && c.verified === true;
        const comparison = c.id === "x-endfolding-rainy-bar-comparison" && c.mode === "Ref2VA" && c.sourceUrl === "https://x.com/EndFolding79421/status/2086584639091536239";
        const community = c.promptProvenance === "creator-verbatim" && c.sourceType === "x" && (["manual", "trending"].includes(String(pick.basis)) || comparison);
        if ((!official && !community) || !stringValue(c.prompt).trim() || !stringValue(c.sourceUrl) || !stringValue(c.mediaUrl) || !stringValue(c.posterUrl)) return [];
        const provenance = official ? "官方原始提示词" : comparison ? "公开模型对照 · 作者原词" : "社区精选 · 作者原词";
        const mode = stringValue(c.mode) || "Unknown";
        const inputs = stringArray(c.inputTypes).join(" / ");
        return [{
            id: c.id, title: c.title, prompt: c.prompt, author: c.author,
            description: [stringValue(c.summary), provenance, "原始模式：" + mode, inputs && "原始输入：" + inputs, "保留原文；本地 H3 Ref2VA 需六段式及有序图片参考，其他格式须自行调整。"].filter(Boolean).join(" · "),
            tags: [provenance, mode, ...stringArray(c.tags)],
            createdAt: c.publishedAt, updatedAt: c.addedAt,
            sourceUrl: c.sourceUrl, coverUrl: absoluteUrl(homepage, stringValue(c.posterUrl)),
            videoUrl: absoluteUrl(homepage, stringValue(c.mediaUrl)), videoMode: mode,
        }];
    }).sort((a, b) => Number(b.videoMode === "Ref2VA") - Number(a.videoMode === "Ref2VA"));
}

function normalizeItems(values: unknown[], source: PromptSource) {
    const seen = new Set<string>();
    const items: RawPrompt[] = [];
    values.forEach((value, index) => {
        const record = asRecord(value);
        const title = stringValue(record.title).trim();
        const prompt = stringValue(record.prompt).trim();
        if (!title || !prompt) return;
        const id = stringValue(record.id).trim() || `${source.id}-${leftPad(index + 1)}`;
        if (seen.has(id)) return;
        seen.add(id);
        const referenceImageUrls = stringArray(record.referenceImageUrls).map((url) => absoluteUrl(source.url, url));
        const coverUrl = absoluteUrl(source.url, stringValue(record.coverUrl)) || referenceImageUrls[0] || "";
        items.push({
            id,
            title,
            prompt,
            description: stringValue(record.description),
            coverUrl,
            referenceImageUrls,
            tags: stringArray(record.tags),
            preview: stringValue(record.preview),
            createdAt: stringValue(record.createdAt),
            updatedAt: stringValue(record.updatedAt),
            author: stringValue(record.author),
            sourceUrl: absoluteUrl(source.url, stringValue(record.sourceUrl)),
            imageMode: optionalString(record.imageMode),
            imageModel: optionalString(record.imageModel),
            imageSize: optionalString(record.imageSize),
            imageCount: optionalNumber(record.imageCount),
            videoUrl: optionalString(absoluteUrl(source.url, stringValue(record.videoUrl))),
            videoMode: optionalString(record.videoMode),
        });
    });
    return items;
}

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function stringValue(value: unknown) {
    return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function stringArray(value: unknown) {
    return Array.isArray(value) ? value.map(stringValue).map((item) => item.trim()).filter(Boolean) : [];
}

function optionalString(value: unknown) {
    const result = stringValue(value).trim();
    return result || undefined;
}

function optionalNumber(value: unknown) {
    const result = Number(value);
    return Number.isFinite(result) && result > 0 ? result : undefined;
}

function absoluteUrl(baseUrl: string, path: string) {
    if (!path) return "";
    try {
        return new URL(path, baseUrl).toString();
    } catch {
        return path;
    }
}

function leftPad(value: number) {
    return String(value).padStart(4, "0");
}
