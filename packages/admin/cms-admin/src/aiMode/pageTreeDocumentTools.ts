import type { AiModeTool } from "./AiModeToolsets";
import { type AiModeEditableBlocks, createAiModeEditBlocksTool } from "./blockEditTool";

export type AiModePageTreeDocumentState = {
    pageTreeNodeId: string;
    documentType: string;
    documentId: string;
    path?: string;
    activeTab?: string;
    selectedBlockRoute?: string;
    hasChanges: boolean;
};

export const createPageTreeDocumentTools = ({
    state,
    getDocumentSummary,
    editableBlocks,
    schemaNameExamples,
}: {
    state: AiModePageTreeDocumentState;
    getDocumentSummary: () => Record<string, unknown>;
    editableBlocks: AiModeEditableBlocks;
    schemaNameExamples?: string;
}): AiModeTool[] => {
    const rootNames = editableBlocks.roots.map(({ name }) => name).join(", ");

    return [
        {
            name: "get_page_state",
            description:
                `Get the live state of the page currently open in the editor: per root block (${rootNames}) the block structure with the route of every block in a list, the fields of every block by name, the texts that aren't a field (e.g. of rich text), and referenced files, links, and videos. Use this whenever the user asks about the page they are editing — unlike get_page, it includes unsaved changes. To change any of it, pass the routes it reports to edit_blocks. ` +
                "The text the user has selected in the admin is in the context as 'selection', not here: when the user refers to 'this text', 'the selection', or similar, they mean it. If a block is open ('selectedBlockRoute' in the page's context), the selection is usually in that block, whose key is in its route.",
            inputSchema: { type: "object", properties: {} },
            readOnlyHint: true,
            handler: () => ({ ...state, document: getDocumentSummary() }),
        },
        createAiModeEditBlocksTool({
            ...editableBlocks,
            name: "edit_blocks",
            description:
                `Change any block of the page currently open in the editor — any of its root blocks (${rootNames}): insert, update, remove, move, hide, and show blocks, and update the fields of any block, however deeply it is nested. ` +
                "Use this tool whenever the user asks for anything on the page to be written, changed, or rearranged — e.g. to write or rewrite a text, shorten, translate, or correct it, change a headline, button, link, or image, add or remove a section, reorder blocks, or change the meta description.",
            contentName: "the page",
            stateToolName: "get_page_state",
            schemaNameExamples,
        }),
    ];
};
