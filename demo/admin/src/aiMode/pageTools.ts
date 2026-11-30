import type { AiModeTool } from "./AiModeToolsets";
import {
    asBlockEditOperations,
    createBlockEditOperationsSchema,
    describeBlockEditBatch,
    describeBlockEditResults,
    describeBlockSchemaLookup,
} from "./blockEditTool";
import type { BlockRoot } from "./blockRoutes";
import type { EditBlocks } from "./planBlockEdits";

export type AiModePageState = {
    pageTreeNodeId: string;
    documentType: string;
    documentId?: string;
    path: string;
    activeTab?: string;
    selectedBlockRoute?: string;
    hasChanges: boolean;
};

export const createPageTools = ({
    pageState,
    roots,
    getDocumentSummary,
    editBlocks,
}: {
    pageState: AiModePageState;
    /** The root blocks of the page that edit_blocks can change, e.g. its content. */
    roots: ReadonlyArray<Pick<BlockRoot, "name" | "schemaBlockName">>;
    getDocumentSummary: () => Record<string, unknown>;
    editBlocks: EditBlocks;
}): AiModeTool[] => [
    {
        name: "get_page_state",
        description:
            `Get the live state of the page currently open in the editor: per root block (${roots.map(({ name }) => name).join(", ")}) the block structure with the route of every block in a list, text contents, and referenced files, links, and videos, plus the SEO settings. Use this whenever the user asks about the page they are editing — unlike get_page, it includes unsaved changes. To change any of it, pass the routes it reports to edit_blocks. ` +
            "The text the user has selected in the admin is in the context as 'selection', not here: when the user refers to 'this text', 'the selection', or similar, they mean it. If a block is open ('selectedBlockRoute' in the page's context), the selection is usually in that block, whose key is in its route.",
        inputSchema: { type: "object", properties: {} },
        readOnlyHint: true,
        handler: () => ({ ...pageState, document: getDocumentSummary() }),
    },
    {
        name: "edit_blocks",
        description:
            `Change any block of the page currently open in the editor — its content, its stage, or its SEO settings: insert, update, remove, move, hide, and show blocks, and update the fields of any block, however deeply it is nested. ` +
            `Use this tool whenever the user asks for anything on the page to be written, changed, or rearranged — e.g. to write or rewrite a text, shorten, translate, or correct it, change a headline, button, link, or image, add or remove a section, reorder blocks, or change the meta description. ` +
            `Make the change with this tool rather than writing the new text into the chat or telling the user how to make it by hand. The chat asks the user to approve every call before it runs, so call the tool instead of asking for permission in the chat first. ` +
            `The changes are applied as unsaved changes, exactly as if the user had made them by hand, so the user sees them in the editor, and saves or discards them. ` +
            `A request about 'this text' is about the text in the context's 'selection': change only that part of the block's text and keep the rest. ` +
            `Typical flow: get_page_state for the routes and types of the blocks, get_block_schema for the fields of the blocks to change (see below), then one edit_blocks call; afterwards, tell the user briefly what was changed and that the page still has to be saved. ${describeBlockEditBatch(
                { stateToolName: "get_page_state" },
            )}${describeBlockSchemaLookup({ roots })}: 'media' is the 'StandaloneMedia' block rather than the 'Media' block that also exists, and 'image' is the 'DamImage' block.`,
        inputSchema: {
            type: "object",
            properties: {
                operations: createBlockEditOperationsSchema({ stateToolName: "get_page_state" }),
            },
            required: ["operations"],
        },
        // The chat runs a tool without asking only if it is read-only, so the user approves every edit.
        readOnlyHint: false,
        handler: async (args, { clearTextSelection }) => {
            const { results } = await editBlocks({ operations: asBlockEditOperations(args.operations, { stateToolName: "get_page_state" }) });
            const { changes, ...result } = describeBlockEditResults({ results, unsavedIn: "the page" });

            if (changes > 0) {
                // The selection is the text before the change. The user selects again to ask about the new text.
                clearTextSelection();
            }

            return result;
        },
    },
];
