import {definePlugin,contribute} from "@infinite-canvas/plugin-sdk";
import {settings,canvasSideTabs} from "@infinite-canvas/plugin-sdk/builtin";
import {registerTools} from "./tools";
import {connection,storyTab} from "./views";
export default definePlugin({contributions:[contribute(settings,{id:connection.id,value:connection}),contribute(canvasSideTabs,{id:"canvas-lab-director:story",value:storyTab})],setup:registerTools});
