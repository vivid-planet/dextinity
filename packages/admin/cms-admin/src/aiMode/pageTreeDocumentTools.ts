import type { AiModeTool } from "./AiModeToolsets";
import { type AiModeEditableBlocks, createAiModeEditBlocksTool } from "./blockEditTool";

export const pageTreeDocumentToolsetId = "pageTreeDocument";

export type AiModePageTreeDocumentState = {
    pageTreeNodeId: string;
    documentType: string;
    documentId: string;
    path?: string;
    activeRootBlock?: string;
    selectedBlockRoute?: string;
    hasChanges: boolean;
};

/** E.g. "predefined page" for the document type "PredefinedPage". */
export const getDocumentTypeLabel = (documentType: string) => documentType.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();

/** The tools are named after the document type, e.g. `get_link_state` and `edit_link_blocks` in the editor of a link. */
const getPageTreeDocumentToolNames = (documentType: string) => {
    const name = getDocumentTypeLabel(documentType).replace(/ /g, "_");
    return { stateToolName: `get_${name}_state`, editBlocksToolName: `edit_${name}_blocks` };
};

export const createPageTreeDocumentTools = ({
    state,
    getDocumentSummary,
    editableBlocks,
    useCaseExamples = "to write or rewrite a text, shorten, translate, or correct it, change a headline, button, link, or image, add or remove a section, or reorder blocks",
}: {
    state: AiModePageTreeDocumentState;
    getDocumentSummary: () => Record<string, unknown>;
    editableBlocks: AiModeEditableBlocks;
    /** See `useAiModePageTreeDocumentToolset`. */
    useCaseExamples?: string;
}): AiModeTool[] => {
    const documentLabel = getDocumentTypeLabel(state.documentType);
    const { stateToolName, editBlocksToolName } = getPageTreeDocumentToolNames(state.documentType);
    const rootNames = editableBlocks.roots.map(({ name }) => name).join(", ");

    return [
        {
            name: stateToolName,
            description:
                `Get the live state of the ${documentLabel} currently open in the editor: per root block (${rootNames}) the block structure with the route of every block in a list, the fields of every block by name ('fields'), apart from the blocks inside it that aren't in a list, which are under 'childBlocks' with their routes, the texts that aren't a field (e.g. of rich text), and referenced files, links, and videos. Use this whenever the user asks about the ${documentLabel} they are editing — unlike the tools of the MCP server, which read what was saved, it includes unsaved changes. To change any of it, pass the routes it reports to ${editBlocksToolName}. ` +
                `The text the user has selected in the admin is in the context as 'selection', not here: when the user refers to 'this text', 'the selection', or similar, they mean it. If a block is open ('selectedBlockRoute' in the ${documentLabel}'s context, the path of the admin's URL below the root block 'activeRootBlock'), the selection is usually in that block, whose key is in that path.`,
            inputSchema: { type: "object", properties: {} },
            readOnlyHint: true,
            handler: () => ({ ...state, document: getDocumentSummary() }),
        },
        createAiModeEditBlocksTool({
            ...editableBlocks,
            name: editBlocksToolName,
            description:
                `Change any block of the ${documentLabel} currently open in the editor — any of its root blocks (${rootNames}): insert, update, remove, move, hide, and show blocks, and update the fields of any block, however deeply it is nested. ` +
                `Use this tool whenever the user asks for anything in the ${documentLabel} to be written, changed, or rearranged — e.g. ${useCaseExamples}.`,
            contentName: `the ${documentLabel}`,
            stateToolName,
        }),
    ];
};
