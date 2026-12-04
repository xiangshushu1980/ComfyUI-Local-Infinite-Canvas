import {definePlugin,contribute} from "@infinite-canvas/plugin-sdk";
import {settings,canvasSideTabs,menus} from "@infinite-canvas/plugin-sdk/builtin";
import {registerTools} from "./tools";
import {connection,storyTab} from "./views";
import {scriptMenu} from "./script-node";
export default definePlugin({contributions:[contribute(settings,{id:connection.id,value:connection}),contribute(canvasSideTabs,{id:"canvas-lab-director:story",value:storyTab}),contribute(menus,{id:scriptMenu.id,value:scriptMenu})],setup:registerTools});
