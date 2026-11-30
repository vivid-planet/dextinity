import type { AiModeTool } from "./AiModeToolsets";
import {
    asBlockEditOperations,
    createBlockEditOperationsSchema,
    describeBlockEditBatch,
    describeBlockEditResults,
    describeBlockEditRoots,
    describeBlockSchemaLookup,
} from "./blockEditTool";
import type { BlockEditRoot } from "./blockTree";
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
    /** The root blocks of the page's document, e.g. its content, stage, and SEO. */
    roots: readonly BlockEditRoot[];
    getDocumentSummary: () => Record<string, unknown>;
    editBlocks: EditBlocks;
}): AiModeTool[] => [
    {
        name: "get_page_state",
        description:
            "Get the live state of the page currently open in the editor: per root block (content, stage, SEO) the block structure, text contents, and referenced files, links, and videos, plus the SEO settings. Use this whenever the user asks about the page they are editing — unlike get_page, it includes unsaved changes. To change any of them, pass the keys it reports to edit_blocks. " +
            "The text the user has selected in the admin is in the context as 'selection', not here: when the user refers to 'this text', 'the selection', or similar, they mean it. If a block is open ('selectedBlockRoute' in the page's context), the selection is usually in that block.",
        inputSchema: { type: "object", properties: {} },
        readOnlyHint: true,
        handler: () => ({ ...pageState, document: getDocumentSummary() }),
    },
    {
        name: "edit_blocks",
        description:
            `Change the blocks of the page currently open in the editor — its content, its stage, and its SEO settings: insert, update, remove, move, hide, and show blocks, also blocks nested inside others. ` +
            `Use this tool whenever the user asks for anything on the page to be written, changed, or rearranged — e.g. to write or rewrite a text, shorten, translate, or correct it, change a headline, button, link, or image, add or remove a section, reorder blocks, or improve the meta description. ` +
            `Make the change with this tool rather than writing the new text into the chat or telling the user how to make it by hand. The chat asks the user to approve every call before it runs, so call the tool instead of asking for permission in the chat first. ` +
            `The changes are applied as unsaved changes, exactly as if the user had made them by hand, so the user sees them in the editor, and saves or discards them. ` +
            `A request about 'this text' is about the text in the context's 'selection': change only that part of the block's text and keep the rest. ` +
            `Typical flow: get_page_state for the keys and types of the blocks, get_block_schema for the fields of the blocks to change (see below), then one edit_blocks call; afterwards, tell the user briefly what was changed and that the page still has to be saved. ${describeBlockEditBatch(
                { stateToolName: "get_page_state" },
            )}` +
            `${describeBlockEditRoots(roots)}${describeBlockSchemaLookup()} In the content, 'media' is the 'StandaloneMedia' block rather than the 'Media' block that also exists, and 'image' is the 'DamImage' block.`,
        inputSchema: {
            type: "object",
            properties: {
                operations: createBlockEditOperationsSchema({ stateToolName: "get_page_state", rootNames: roots.map(({ name }) => name) }),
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
