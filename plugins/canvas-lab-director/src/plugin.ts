import {definePlugin,contribute} from "@infinite-canvas/plugin-sdk";
import {canvasSideTabs,menus} from "@infinite-canvas/plugin-sdk/builtin";
import {registerTools} from "./tools";
import {storyTab} from "./views";
import {recycleMenu} from "./recycle";
import {scriptMenu} from "./script-node";
export default definePlugin({contributions:[contribute(canvasSideTabs,{id:"canvas-lab-director:story",value:storyTab}),contribute(menus,{id:scriptMenu.id,value:scriptMenu}),contribute(menus,{id:recycleMenu.id,value:recycleMenu})],setup:registerTools});
