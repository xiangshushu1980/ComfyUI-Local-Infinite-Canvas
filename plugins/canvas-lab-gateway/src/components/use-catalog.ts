import { useEffect, useState } from 'react';
import type { PluginContext } from '@infinite-canvas/plugin-sdk';
import { GatewayClient, endpointKey, type Catalog } from '../api/client';

export function useCatalog(ctx: PluginContext) {
    const [catalog, setCatalog] = useState<Catalog | null>(null);
    const [client, setClient] = useState<GatewayClient | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [revision, setRevision] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        const signal = AbortSignal.any([ctx.signal, controller.signal]);
        setCatalog(null); setClient(null); setError(''); setLoading(true);
        void (async () => {
            try {
                const address = await ctx.storage.get<string>(endpointKey);
                if (!address) throw new Error('请先在插件设置中保存 Gateway 地址');
                const api = new GatewayClient(address, signal);
                const data = await api.catalog();
                if (!signal.aborted) { setClient(api); setCatalog(data); }
            } catch (e) { if (!signal.aborted) setError(String(e)); }
            finally { if (!signal.aborted) setLoading(false); }
        })();
        return () => controller.abort();
    }, [ctx, revision]);
    return { catalog, client, error, loading, refresh: () => setRevision(n => n + 1) };
}
