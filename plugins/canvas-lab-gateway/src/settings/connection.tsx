import { useEffect, useState } from 'react';
import type { PluginContext, PluginSettings } from '@infinite-canvas/plugin-sdk';
import { Input } from '@infinite-canvas/plugin-sdk/ui/input';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { endpointKey, GatewayClient, localEndpoint } from '../api/client';

function Connection({ ctx }: { ctx: PluginContext }) {
    const [value, setValue] = useState('');
    const [status, setStatus] = useState('');
    const [busy, setBusy] = useState(false);
    const [ready, setReady] = useState(false);
    useEffect(() => {
        let active = true;
        setReady(false);
        void ctx.storage.get<string>(endpointKey).then(v => { if (active) setValue(v ?? ''); }).catch(e => { if (active) setStatus(String(e)); }).finally(() => { if (active) setReady(true); });
        return () => { active = false; };
    }, [ctx]);
    async function save() {
        setBusy(true); setStatus('');
        try {
            const address = localEndpoint(value);
            const catalog = await new GatewayClient(address, ctx.signal).catalog();
            if (ctx.signal.aborted) return;
            await ctx.storage.set(endpointKey, address);
            setValue(address); setStatus('已保存：' + catalog.workflows.length + ' 个工作流 / ' + catalog.models.length + ' 个可见模型');
        } catch (e) { if (!ctx.signal.aborted) setStatus(String(e)); }
        finally { if (!ctx.signal.aborted) setBusy(false); }
    }
    return <div className="space-y-3">
        <label htmlFor="gateway-endpoint">Gateway 地址</label>
        <Input id="gateway-endpoint" disabled={!ready || busy} placeholder="http://127.0.0.1:18199" value={value} onChange={e => setValue(e.target.value)} />
        <Button disabled={!ready || busy || !value.trim()} onClick={() => void save()}>连接并保存</Button>
        <p role="status">{status}</p>
        <p className="text-sm text-muted-foreground">仅连接明确配置的本地服务。本阶段不生成媒体。</p>
    </div>;
}
export const connection: PluginSettings = { id: 'canvas-lab-gateway:connection', title: '连接', Content: Connection };
