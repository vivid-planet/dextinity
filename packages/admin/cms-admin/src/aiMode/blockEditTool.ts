import type { BlockContext } from "../blocks/context/BlockContext";
import type { BlockInterface } from "../blocks/types";
import type { AiModeTool, AiModeToolHelpers } from "./AiModeToolsets";
import { describeType } from "./blockProps";
import type { AiModeBlockRoot, BlockRootStates } from "./blockRoutes";
import { type BlockEditOperation, type BlockEditResult, describeOperation, isBlockEditChange, planBlockEdits } from "./planBlockEdits";

/**
 * The blocks a block editing tool changes: any block below its roots, e.g. below the content, the stage, and the SEO settings of
 * a page.
 *
 * @experimental
 */
export type AiModeEditableBlocks = {
    roots: AiModeBlockRoot[];
    /**
     * Whether a block may be inserted, when the content scope offers fewer blocks than a list supports, e.g. as `isBlockSupported`
     * of the blocks config decides. Blocks already there can still be edited.
     */
    isBlockInsertable?: (block: BlockInterface) => boolean;
    blockContext: BlockContext;
    /** The current states of the roots, by their names. They are read again after planning, to reject a batch when they changed meanwhile. */
    getStates: () => BlockRootStates;
    /** Applies the new states of the roots a batch changed in one update, so that the content is marked as changed once. */
    updateStates: (changedStates: BlockRootStates) => void;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const blockEditOperations = ["insert", "update", "remove", "move", "show", "hide"] as const;

const isBlockEditOperation = (value: unknown): value is BlockEditOperation["operation"] =>
    blockEditOperations.some((candidate) => candidate === value);

/**
 * The JSON schema of the operations a block editing tool takes, as `asBlockEditOperations` checks them.
 * `stateToolName` is the tool that reports the routes of the blocks, e.g. get_page_state.
 */
function createBlockEditOperationsSchema({ stateToolName }: { stateToolName: string }) {
    return {
        type: "array",
        description: "The changes to apply, in the order they should be applied.",
        items: {
            type: "object",
            properties: {
                operation: {
                    type: "string",
                    enum: [...blockEditOperations],
                    description:
                        "The change to make: 'insert' adds a block, 'update' changes the content of one, 'remove' takes one out, 'move' reorders one, 'show' and 'hide' decide whether one is rendered on the site. A hidden block stays where it is with its content intact.",
                },
                route: {
                    type: "string",
                    description: `The block to act on, as ${stateToolName} reports the routes of the blocks, or continued below one (see the tool's description). insert: the list to insert into, e.g. the route of a root such as 'content'. update: any block. remove, move, show, hide: a block in a list.`,
                },
                type: {
                    type: "string",
                    description: `insert: the block type to insert, as ${stateToolName} reports the types of the blocks; not needed for a list whose blocks are all of one type. Pass an unknown value to list the insertable types.`,
                },
                props: {
                    type: "object",
                    description:
                        "insert, update: the block's fields, in the shape the block is saved in ('inputFields'), per the schema the tool's description says how to find. On an update, fields that are left out keep their current value, nested fields included, so only what should change has to be passed; a list, however, is passed whole and replaces the current one. The 'attachedBlocks' of a one-of block (e.g. a link or media) are merged by their 'type' instead, and the types not passed are kept: to switch the type, pass the new 'activeType', plus an entry for it in 'attachedBlocks' with its props unless the block already has one.",
                },
                index: {
                    type: "number",
                    description:
                        "insert: the position among the existing blocks (0 inserts at the top), appended at the end when omitted. move: the position the block should end up at, counted in the resulting order, so 0 moves it to the top and the number of the last position moves it to the bottom; required for a move.",
                },
            },
            required: ["operation"],
            // "anyOf" rather than "oneOf" because that is the keyword tool schemas support, and "operation" makes the
            // branches mutually exclusive anyway. A tool schema is guidance to the agent, not enforced before the
            // handler runs, so asBlockEditOperations checks the same requirements itself.
            anyOf: [
                { properties: { operation: { const: "insert" } }, required: ["operation", "route", "props"] },
                { properties: { operation: { const: "update" } }, required: ["operation", "route", "props"] },
                { properties: { operation: { const: "remove" } }, required: ["operation", "route"] },
                { properties: { operation: { const: "move" } }, required: ["operation", "route", "index"] },
                { properties: { operation: { const: "show" } }, required: ["operation", "route"] },
                { properties: { operation: { const: "hide" } }, required: ["operation", "route"] },
            ],
        },
    };
}

/**
 * The schema states the required fields per operation, but a tool schema is guidance to the agent
 * rather than something the host enforces, and a missing field otherwise surfaces one step later as
 * a lookup for the empty string.
 */
const requireField = ({
    value,
    field,
    purpose,
    position,
    operation,
}: {
    value: unknown;
    field: string;
    purpose: string;
    position: number;
    operation: string;
}): string => {
    if (typeof value !== "string" || value.length === 0) {
        throw new Error(`${describeOperation(position, operation)} needs a "${field}", ${purpose}.`);
    }
    return value;
};

/**
 * Only the shape of an operation is checked here — whether a route resolves, whether a type exists, and
 * whether the props fit are questions for the actual content, answered while the batch is planned.
 */
function asBlockEditOperations(value: unknown, { stateToolName }: { stateToolName: string }): BlockEditOperation[] {
    if (!Array.isArray(value)) {
        throw new Error(`"operations" must be an array of the changes to apply, but was ${describeType(value)}.`);
    }
    if (value.length === 0) {
        throw new Error(`"operations" is empty, so there is nothing to apply.`);
    }

    const routePurpose = `the route of the block to act on, as ${stateToolName} reports it`;

    return value.map((entry, position) => {
        if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
            throw new Error(`${describeOperation(position)} must be an object describing one change, but was ${describeType(entry)}.`);
        }

        const { operation, route, type, props, index } = entry as Record<string, unknown>;
        if (!isBlockEditOperation(operation)) {
            throw new Error(`${describeOperation(position)} has no valid "operation". It must be one of: ${blockEditOperations.join(", ")}.`);
        }

        switch (operation) {
            case "insert":
                return {
                    operation,
                    route: requireField({ value: route, field: "route", purpose: "the route of the list to insert into", position, operation }),
                    type: typeof type === "string" && type.length > 0 ? type : undefined,
                    props,
                    index: typeof index === "number" ? index : undefined,
                };
            case "update":
                return { operation, route: requireField({ value: route, field: "route", purpose: routePurpose, position, operation }), props };
            case "remove":
                return { operation, route: requireField({ value: route, field: "route", purpose: routePurpose, position, operation }) };
            case "move":
                return {
                    operation,
                    route: requireField({ value: route, field: "route", purpose: routePurpose, position, operation }),
                    // Not defaulted: clampMoveIndex rejects the NaN a missing or non-numeric index
                    // produces, and names what the field is for.
                    index: Number(index),
                };
            case "show":
            case "hide":
                return { operation, route: requireField({ value: route, field: "route", purpose: routePurpose, position, operation }) };
        }
    });
}

/** The rules of a batch of block edits, for the description of a tool that takes `createBlockEditOperationsSchema`. */
function describeBlockEditBatch({ stateToolName }: { stateToolName: string }) {
    return (
        "Pass every change a request needs as one batch. The operations are applied in the order given, each one seeing the content as the preceding ones left it, and they either all apply or none do: an operation that fails — an unknown block type, a route that does not resolve, props that do not fit — leaves the content untouched and says what was wrong, so nothing is left half-changed. " +
        `Blocks are addressed by their 'route', which ${stateToolName} reports for every block in a list, e.g. 'content/<key>'. A route continues below a block by the segments of its saved shape: the name of a field holding a block, the key of an item in a list, the type of a one-of block's variant (e.g. 'image' below a media field), or 'block' below an optional block. ` +
        "Any block can be updated, e.g. a single field of a block nested deep inside another one, so update the block closest to the change rather than its parent. A name in a block's 'fields' is set in the props of an update of that block, and is no segment of a route; a block under 'childBlocks' is addressed by its route. Only the blocks of a list, such as the content's, can be inserted, removed, moved, shown, and hidden. A block inserted by the batch cannot be addressed by a later operation in it, because its key is generated on insertion; its route is in the result. "
    );
}

/** How the agent finds the fields of a block, starting from the schemas of the roots that routes start with. */
function describeBlockSchemaLookup({ roots }: { roots: ReadonlyArray<Pick<AiModeBlockRoot, "name" | "schemaBlockName">> }) {
    return (
        `The routes start with ${roots.map(({ name, schemaBlockName }) => `'${name}', the '${schemaBlockName}' block`).join(", ")}. To find out what to pass for a block, call get_block_schema for the root's block and follow the route through its inputFields to the block's name — through 'blocks' -> 'props' by the block's type for a block in a list — then call get_block_schema for that name. ` +
        "Do not guess a block's name from its type, because the two differ, and a name that exists is not proof that it is the right one"
    );
}

/** The result of a block editing tool, counting the changes, which are unsaved. */
function describeBlockEditResults({ results, unsavedIn }: { results: BlockEditResult[]; unsavedIn: string }) {
    const changes = results.filter(isBlockEditChange).length;
    if (changes === 0) {
        return { changes, message: "Nothing changed: every block is already in the state it was asked to be put in.", results };
    }
    return {
        changes,
        message: `Applied ${changes} ${changes === 1 ? "change" : "changes"} to ${unsavedIn}. The ${changes === 1 ? "change is" : "changes are"} unsaved — the user has to save it.`,
        results,
    };
}

/**
 * Plans the operations against the blocks and applies them as one batch: all or nothing, and rejected as a whole when a root it
 * changes changed while it was planned. Returns the tool's result.
 */
async function editBlocks({
    operations,
    editableBlocks: { roots, isBlockInsertable, blockContext, getStates, updateStates },
    contentName,
    stateToolName,
    clearTextSelection,
}: {
    operations: unknown;
    editableBlocks: AiModeEditableBlocks;
    /** Names the content in the result, e.g. "the page". */
    contentName: string;
    stateToolName: string;
} & AiModeToolHelpers) {
    const plannedStates = getStates();
    const { changedStates, results } = await planBlockEdits({
        roots,
        states: plannedStates,
        operations: asBlockEditOperations(operations, { stateToolName }),
        isBlockInsertable,
        blockContext,
    });

    const changedRoots = Object.keys(changedStates);
    if (changedRoots.length > 0) {
        // Planning awaits conversions that can query the API. Applied to roots that changed meanwhile, by the user or because
        // other content was opened, the batch would undo those changes or edit the wrong content, so it is rejected as a whole.
        const currentStates = getStates();
        if (changedRoots.some((root) => currentStates[root] !== plannedStates[root])) {
            throw new Error(
                `${capitalize(contentName)} changed while the edits were prepared, so none of the operations were applied. Call ${stateToolName} again and retry.`,
            );
        }
        updateStates(changedStates);
    }

    const { changes, ...result } = describeBlockEditResults({ results, unsavedIn: contentName });
    if (changes > 0) {
        // The selection is the text before the change. The user selects again to ask about the new text.
        clearTextSelection();
    }
    return result;
}

/**
 * A tool that changes any block below its roots: it inserts, removes, moves, hides, and shows the blocks of a list, and updates
 * the fields of any block, however deeply it is nested. The changes are unsaved, as if the user had made them by hand, and the
 * user approves every call.
 *
 * @experimental
 */
export function createAiModeEditBlocksTool({
    name,
    description,
    contentName,
    stateToolName,
    ...editableBlocks
}: AiModeEditableBlocks & {
    /** The tool's name, e.g. "edit_page_blocks". */
    name: string;
    /** The start of the tool's description: what the tool changes, and which requests it is for. */
    description: string;
    /** Names the content in the description and the result, e.g. "the page". */
    contentName: string;
    /** The tool that reports the routes and types of the blocks, e.g. "get_page_state". */
    stateToolName: string;
}): AiModeTool {
    return {
        name,
        description:
            `${description} ` +
            `Make the change with this tool rather than writing the new text into the chat or telling the user how to make it by hand. The chat asks the user to approve every call before it runs, so call the tool instead of asking for permission in the chat first. ` +
            `The changes are applied as unsaved changes, exactly as if the user had made them by hand, so the user sees them in the admin, and saves or discards them. ` +
            `A request about 'this text' is about the text in the context's 'selection': change only that part of the block's text and keep the rest. ` +
            `Typical flow: ${stateToolName} for the routes and types of the blocks, get_block_schema for the fields of the blocks to change (see below), then one ${name} call; afterwards, tell the user briefly what was changed and that ${contentName} still has to be saved. ${describeBlockEditBatch(
                { stateToolName },
            )}${describeBlockSchemaLookup({ roots: editableBlocks.roots })}.`,
        inputSchema: {
            type: "object",
            properties: { operations: createBlockEditOperationsSchema({ stateToolName }) },
            required: ["operations"],
        },
        // The chat runs a tool without asking only if it is read-only, so the user approves every edit.
        readOnlyHint: false,
        handler: (args, helpers) => editBlocks({ operations: args.operations, editableBlocks, contentName, stateToolName, ...helpers }),
    };
}
