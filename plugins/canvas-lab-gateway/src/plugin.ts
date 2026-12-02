import { contribute, definePlugin } from '@infinite-canvas/plugin-sdk';
import { canvasSideTabs, nodes, settings } from '@infinite-canvas/plugin-sdk/builtin';
import { connection } from './settings/connection';
import { catalogTab } from './sidebar/catalog';
import { workflowNode } from './nodes/workflow';

export default definePlugin({
    contributions: [
        contribute(settings, { id: connection.id, value: connection }),
        contribute(canvasSideTabs, { id: 'canvas-lab-gateway:catalog', value: catalogTab }),
        contribute(nodes, { id: workflowNode.type, value: workflowNode }),
    ],
});
