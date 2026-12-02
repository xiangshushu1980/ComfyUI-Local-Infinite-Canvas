/** Director-only execution port. No implicit model client, auth or transport. */
export type DirectorEmit = (type: string, payload: unknown) => void;
export type DirectorTurnRequest = {
    cwd: string; threadId?: string; model?: string; effort?: "low" | "medium";
    emit: DirectorEmit; onThread: (id: string) => void;
    beforeSend: () => string | null; onTurn: (id: string) => void;
    schema: Record<string, unknown>;
};
export type DirectorTurnResult = { status?: string; threadId?: string; turnId?: string; output?: string };
export type DirectorTurnRunner = (request: DirectorTurnRequest) => Promise<DirectorTurnResult | null>;
