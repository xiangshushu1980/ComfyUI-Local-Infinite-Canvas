export type Value = string | number | boolean;
export type Availability = { available: boolean; problems: { type: string; message: string }[]; variants?: Record<string, Availability> };
export type Workflow = { id: string; label: string; hidden?: boolean; availability: Availability };
export type Parameter = { key: string; label?: string; type?: string; default?: Value; options?: Value[]; min?: number; max?: number; step?: number; description?: string };
export type Field = { key: string; default?: Value; required?: boolean; random?: boolean; from?: string; transform?: string };
export type Schema = { id: string; label: string; fields: Field[]; parameters: Parameter[]; variantModes: string[]; variantLabels: Record<string, string>; lora?: { filter?: string } };
export type Model = { id: string; metadata: { workflowId: string; label: string; baseModel?: string | null; parameters: Parameter[]; availability: Availability } };
export type Source = { relative: string; name: string; format: string };
export type FreeWorkflow = { id: string; name: string; sourceRel: string; outputType: string | null; archived: boolean; prompt: boolean; textInputs: {node: string; input: string; label: string; default: string; role: string}[]; imageInputs: number; size: {width:number;height:number} | null; aspectRatio: string | null; aspectRatios: string[]; count: number | null; hasSeed: boolean; seed: string | null; updatedAt: string; sourceChanged: boolean; sourceMissing: boolean; warnings: string[] };
export type Catalog = { workflows: Workflow[]; models: Model[]; loras: string[]; sources: Source[]; free: FreeWorkflow[] };
export const endpointKey = 'gatewayEndpoint';

// Only explicitly configured local HTTP origins, with no credentials or implicit fallback.
export function localEndpoint(value: string) {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || !['127.0.0.1', 'localhost', 'canvas.localhost', '[::1]'].includes(url.hostname) ||
        url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('请输入本地 Gateway 的完整服务地址（不含路径或凭据）');
    return url.origin;
}
export class GatewayClient {
    private readonly base: string;
    constructor(base: string, private readonly signal: AbortSignal) { this.base = localEndpoint(base); }
    private async request<T>(route: string, body?: object): Promise<T> {
        const response = await fetch(this.base + route, {
            signal: this.signal, credentials: 'omit', redirect: 'error', cache: 'no-store',
            ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
        });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error?.message || json.error?.code || 'Gateway HTTP ' + response.status);
        return json as T;
    }
    workflows() { return this.request<{ workflows: Workflow[] }>('/api/workflows'); }
    models() { return this.request<{ data: Model[] }>('/v1/models'); }
    schema(id: string) { return this.request<{ schema: Schema }>('/api/workflows/' + encodeURIComponent(id) + '/schema'); }
    loras() { return this.request<{ loras: string[] }>('/api/loras'); }
    sources() { return this.request<{ sources: Source[] }>('/api/free-workflows/sources'); }
    free() { return this.request<{ workflows: FreeWorkflow[] }>('/api/free-workflows'); }
    importSource(path: string) { return this.request<{ workflow: FreeWorkflow }>('/api/free-workflows/import', { path }); }
    sync(id: string) { return this.request<{ changed: boolean; workflow: FreeWorkflow }>('/api/free-workflows/' + encodeURIComponent(id) + '/sync', {}); }
    async catalog(): Promise<Catalog> {
        const [workflows, models, loras, sources, free] = await Promise.all([this.workflows(), this.models(), this.loras(), this.sources(), this.free()]);
        return { workflows: workflows.workflows, models: models.data, loras: loras.loras, sources: sources.sources, free: free.workflows };
    }
}
export function familyLoras(schema: Schema, names: string[]) {
    if (!schema.lora) return [];
    return schema.lora.filter ? names.filter(name => new RegExp(schema.lora!.filter!, 'i').test(name)) : names;
}
