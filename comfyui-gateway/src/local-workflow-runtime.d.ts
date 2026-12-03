export type Graph = Record<string, { class_type: string; inputs: Record<string, unknown>; [key: string]: unknown }>;
export type ComfyFile = { filename: string; subfolder?: string; type: string };
export type ComfyHistory = { prompt: unknown[]; status: { status_str: string; completed: boolean }; outputs?: Record<string, Record<string, ComfyFile[]>> };
export type Lease = { id: string; owner: string; resources: string[]; expiresAt: string };
export type Queue = { queue_running: unknown[]; queue_pending: unknown[] };
export type Provider = {
    instance(): Promise<string>; eligible(): Promise<boolean>;
    lookup(id: string): Promise<Lease | null>; acquire(input: { owner: string; resource: string }): Promise<Lease>;
    heartbeat(id: string): Promise<unknown>; release(id: string): Promise<unknown>;
    queue(): Promise<Queue>; historyAll(): Promise<Record<string, ComfyHistory>>;
    findOwned(owner: string): Promise<Lease[]>;
    submissionContractFor(instance: string): Promise<string | null>;
};
export type JournalAttempt = { requestId?: string; clientId?: string; state: string; graphHashVersion: number; workflowSha256: string; expectedPromptId?: string; promptId?: string; historySha256?: string; terminalStatus?: ComfyHistory["status"]; outputs?: { filename: string; subfolder: string; sha256: string; bytes: number }[] };
export type JournalRecord = { id: string; baseUrl: string; instance?: string; state: string; attempts: JournalAttempt[] };
export type Journal = { unresolved(): JournalRecord[] };
export type Gate = {
    run<T>(options: { maxPrompts: number }, fn: () => Promise<T>): Promise<T>;
    suspendClosedRun(): Promise<void>;
    recoverInFlight(options: { signal: AbortSignal; pollMs?: number }): Promise<{ state: string; id?: string }>;
};
export function createExecutionJournal(dir: string): Journal;
export function createHiveExecutionGate(options: { provider: Provider; journal: Journal; baseUrl: string; uuid: () => string; idleGapMs?: number; heartbeatMs?: number }): Gate;
export function lockStandaloneHiveJournal(dir: string): () => void;
export function createComfyClient(options: { baseUrl: string; executionGate?: Gate; retryAttempts?: number; previewHub?: PreviewHub; pinned?: boolean }): {
    uploadImage(buffer: Buffer, filename: string, mimeType: string): Promise<{ name: string; subfolder: string; type: string }>;
    queue(): Promise<Queue>;
    systemStats(): Promise<{ system?: object; devices?: ComfyDevice[] }>;
    objectInfo(): Promise<Record<string, unknown>>;
    submit(graph: Graph, options: { requestId: string; signal: AbortSignal }): Promise<{ promptId: string; clientId: string }>;
    history(id: string, options: { signal: AbortSignal; observe?: boolean }): Promise<ComfyHistory | null>;
    view(file: ComfyFile, options: { signal: AbortSignal }): Promise<{ buffer: Buffer; contentType: string }>;
};
export type Binding = { node: string; input: string; from?: string; default?: unknown; random?: boolean; required?: boolean; array?: boolean; imageIndex?: number; min?: number; max?: number };
export type Parameter = { key: string; label?: string; type?: string; min?: number; max?: number; step?: number; default?: unknown; options?: (string|number|boolean)[]; description?: string };
export type RegistryEntry = { id: string; name: string; label?: string; type: string; description?: string; hidden?: boolean; nativeGeneration?: unknown; workflow: Graph; bindings: Record<string, Binding>; defaults?: Record<string, unknown>; parameters?: Parameter[]; presets?: Record<string, unknown>; lora?: { filter?: string; source?: string; loader?: string }; variants?: Record<string, RegistryEntry>; outputSize?: Record<string, unknown> };
export function createRegistry(options: { dir: string; logger?: {warn(message: string): void} }): {
    load(): Promise<void>; list(): { id: string; hidden?: boolean }[]; resolve(id: string): RegistryEntry | null;
    resolveForMode(entry: RegistryEntry, mode: string): RegistryEntry;
};
export function isApiWorkflow(value: unknown): value is Graph;
export function buildContext(options: Record<string, unknown>): Record<string, unknown>;
export function applyBindings(graph: Graph, entry: RegistryEntry, context: Record<string, unknown>, options?: {logger?: {warn(message: string): void}}): Graph;
export function reorderQwenEditFiles<T>(files: T[]): T[];
export function reorderQwenEditPrompt(prompt: string, count: number): string;
export function applyLoraChain(graph: Graph, params: Record<string, unknown>, options: { available: string[]; filter?: string; sourceNode?: string; loaderClass?: string }): { workflow: Graph; applied: unknown[] };

export type FreeBindings = { textInputs: {node:string;input:string;label:string;default:string}[]; images:{node:string;input:string;title:string}[]; warnings:string[] };
export type FreeEntry = { id:string;name:string;sourceRel:string;sourceFormat:string;workflow:Graph;bindings:FreeBindings;warnings:string[];archivedAt?:string|null };
export type FreeSource = {relative:string;name:string;format:string};
export type FreePublic = {id:string;name:string;sourceRel:string;sourceChanged:boolean;sourceMissing:boolean;archived:boolean;warnings:string[]};
export function createFreeWorkflowStore(options:{dataDir:string;comfyWorkflowsDir:string;comfy:{objectInfo():Promise<unknown>};strict?:boolean}): {
 load():Promise<void>; listSources():Promise<FreeSource[]>; list(options?:{archived?:boolean}):Promise<FreePublic[]>; get(id:string):FreeEntry|null; importSource(relative:string):Promise<FreeEntry>; sync(id:string):Promise<{changed:boolean;entry:FreeEntry}>;
};
export function detectFreeBindings(graph:Graph, info?:unknown):FreeBindings;

export function createHiveServiceProvider(options:{baseUrl:string;readinessConfig:string;cliPath:string;verifyReceiptContract?:(instance:string)=>Promise<boolean>}):Provider & {canCancelScoped(instance:string):Promise<boolean>;canConfirmFree():Promise<boolean>};

export type ComfyDevice = { type?: string; name?: string; uuid?: string; pci_bus_id?: string; torch_vram_total?: number; torch_vram_free?: number };
export type GpuStats = { gpuAt: string | null; gpuStale: boolean; gpu: { name: string; uuid?: string; pciBusId?: string; memoryUsedMb: number; memoryTotalMb: number }[] };
export function readSystemStats(): Promise<GpuStats>;
type StepPlan = { total: number; steps: Record<string, number>; absolute: Record<string, boolean>; samplers?: string[] };
export function estimateStepPlan(graph: Graph): StepPlan;
export function samplerNodeIds(graph: Graph): string[];
type PreviewHub = {
    ensure(clientId: string): Promise<boolean>;
    bindPrompt(clientId: string, promptId: string, options: { requestId: string; plan: StepPlan }): void;
    getByRequest(requestId: string): { promptId: string; clientId: string; state: string; sampling: boolean; measured: boolean; step: number; total: number } | null;
    connected(clientId: string): boolean;
    close(): void;
};
export function createPreviewHub(options: { comfyUrl: string; strictProgress?: boolean }): PreviewHub;
