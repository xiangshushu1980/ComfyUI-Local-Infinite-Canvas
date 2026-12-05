import { contribute, definePlugin } from "@infinite-canvas/plugin-sdk";
import { nodes, nodeTools, nodeResources, menus } from "@infinite-canvas/plugin-sdk/builtin";
import { professionalDetailMenu } from "./nodes/professional-detail";
import { renderer } from "./nodes/document";
import { toggleEdit } from "./nodeTools/edit";
import { markdownResource } from "./nodeResources/markdown";
import "./styles/markdown.css";

export default definePlugin({
    contributions: [
        contribute(menus, { id: professionalDetailMenu.id, value: professionalDetailMenu }),
        contribute(nodes, { id: renderer.type, value: renderer }),
        contribute(nodeTools, { id: "multi-format-renderer:toggle-edit", value: toggleEdit }),
        contribute(nodeResources, { id: "multi-format-renderer:markdown-resource", value: markdownResource }),
    ],
});
