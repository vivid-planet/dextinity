import { describeType } from "./blockProps";
import type { BlockEditRoot } from "./blockTree";
import { type BlockEditOperation, type BlockEditResult, describeOperation, isBlockEditChange } from "./planBlockEdits";

const blockEditOperations = ["insert", "update", "remove", "move", "show", "hide"] as const;

const isBlockEditOperation = (value: unknown): value is BlockEditOperation["operation"] =>
    blockEditOperations.some((candidate) => candidate === value);

/**
 * The JSON schema of the operations a block editing tool takes, as `asBlockEditOperations` checks them.
 * `stateToolName` is the tool that reports the keys of the blocks, e.g. get_page_state, and `rootNames` are the names
 * of the root blocks, e.g. "content".
 */
export function createBlockEditOperationsSchema({ stateToolName, rootNames }: { stateToolName: string; rootNames: string[] }) {
    const addressing = `the key ${stateToolName} reports for the block, at any depth, or the name of a root block (${rootNames.map((name) => `'${name}'`).join(", ")}). To reach a block that is a field of another block rather than an item of a list, e.g. the blocks of a content group, append the field's name: '<key>/content'`;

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
                        "The change to make: 'insert' adds a block to a list of blocks, 'update' changes the fields of any block, 'remove' takes an item out of its list, 'move' reorders one, 'show' and 'hide' decide whether one is rendered on the site. A hidden block stays where it is with its content intact.",
                },
                parent: {
                    type: "string",
                    description: `insert: the list of blocks to insert into: ${addressing}.`,
                },
                type: {
                    type: "string",
                    description: `insert: the block type to insert, as ${stateToolName} reports the types of the blocks. Omit it for a list of one block, whose items have no type. Pass an unknown value to list the insertable types.`,
                },
                key: {
                    type: "string",
                    description: `update, remove, move, show, hide: the block to change: ${addressing}. Only update takes a root block.`,
                },
                props: {
                    type: "object",
                    description:
                        "insert, update: the block's fields, in the shape the block is saved in ('inputFields'), per the schema the tool's description says how to find. On an update, fields that are left out keep their current value, nested fields included, so only what should change has to be passed; a list, however, is passed whole and replaces the current one. On an insert, fields that are left out take their default value.",
                },
                index: {
                    type: "number",
                    description:
                        "insert: the position in the list (0 inserts at the top), appended at the end when omitted. move: the position the block should end up at, counted in the resulting order, so 0 moves it to the top and the number of the last position moves it to the bottom; required for a move.",
                },
            },
            required: ["operation"],
            // "anyOf" rather than "oneOf" because that is the keyword tool schemas support, and "operation" makes the
            // branches mutually exclusive anyway. A tool schema is guidance to the agent, not enforced before the
            // handler runs, so asBlockEditOperations checks the same requirements itself.
            anyOf: [
                { properties: { operation: { const: "insert" } }, required: ["operation", "parent"] },
                { properties: { operation: { const: "update" } }, required: ["operation", "key", "props"] },
                { properties: { operation: { const: "remove" } }, required: ["operation", "key"] },
                { properties: { operation: { const: "move" } }, required: ["operation", "key", "index"] },
                { properties: { operation: { const: "show" } }, required: ["operation", "key"] },
                { properties: { operation: { const: "hide" } }, required: ["operation", "key"] },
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
 * Only the shape of an operation is checked here — whether a key resolves, whether a type exists, and
 * whether the props fit are questions for the actual content, answered while the batch is planned.
 */
export function asBlockEditOperations(value: unknown, { stateToolName }: { stateToolName: string }): BlockEditOperation[] {
    if (!Array.isArray(value)) {
        throw new Error(`"operations" must be an array of the changes to apply, but was ${describeType(value)}.`);
    }
    if (value.length === 0) {
        throw new Error(`"operations" is empty, so there is nothing to apply.`);
    }

    const keyPurpose = `the block to act on, the key ${stateToolName} reports for it`;

    return value.map((entry, position) => {
        if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
            throw new Error(`${describeOperation(position)} must be an object describing one change, but was ${describeType(entry)}.`);
        }

        const { operation, key, parent, type, props, index } = entry as Record<string, unknown>;
        if (!isBlockEditOperation(operation)) {
            throw new Error(`${describeOperation(position)} has no valid "operation". It must be one of: ${blockEditOperations.join(", ")}.`);
        }

        switch (operation) {
            case "insert":
                return {
                    operation,
                    parent: requireField({
                        value: parent,
                        field: "parent",
                        purpose: `the list of blocks to insert into, the key ${stateToolName} reports for it or the name of a root block`,
                        position,
                        operation,
                    }),
                    type: typeof type === "string" ? type : undefined,
                    props,
                    index: typeof index === "number" ? index : undefined,
                };
            case "update":
                return { operation, key: requireField({ value: key, field: "key", purpose: keyPurpose, position, operation }), props };
            case "remove":
                return { operation, key: requireField({ value: key, field: "key", purpose: keyPurpose, position, operation }) };
            case "move":
                return {
                    operation,
                    key: requireField({ value: key, field: "key", purpose: keyPurpose, position, operation }),
                    // Not defaulted: clampMoveIndex rejects the NaN a missing or non-numeric index
                    // produces, and names what the field is for.
                    index: Number(index),
                };
            case "show":
            case "hide":
                return { operation, key: requireField({ value: key, field: "key", purpose: keyPurpose, position, operation }) };
        }
    });
}

/** The rules of a batch of block edits, for the description of a tool that takes `createBlockEditOperationsSchema`. */
export function describeBlockEditBatch({ stateToolName }: { stateToolName: string }) {
    return (
        "Pass every change a request needs as one batch. The operations are applied in the order given, each one seeing the blocks as the preceding ones left them, and they either all apply or none do: an operation that fails — an unknown block type, a key that does not resolve, props that do not fit — leaves everything untouched and says what was wrong, so nothing is left half-changed. " +
        `Blocks are addressed by the 'key' ${stateToolName} reports for them; a block inserted by the batch cannot be addressed by a later operation in it, because its key is generated on insertion. `
    );
}

/** How the agent finds the fields of a block, starting from the root block it is in. */
export function describeBlockSchemaLookup() {
    return (
        "To find out what to pass, start at the root block's schema: call get_block_schema for it and follow its fields down to the block, through the inputFields -> blocks -> props mapping of a list for the type of an item, then call get_block_schema for the block's name for the fields to put in 'props'. " +
        "Do not guess a block's name from its type — resolve it through that mapping, because the two differ, and a name that exists is not proof that it is the right one."
    );
}

/** What the agent needs to know of the root blocks a tool edits: their names, where their schemas start, and whether they hold a list. */
export function describeBlockEditRoots(roots: readonly BlockEditRoot[]) {
    const describeRoot = ({ name, block, schemaBlockName }: BlockEditRoot) => {
        const list = block.childBlockList;
        const kind = !list
            ? `which holds no list, so its fields are changed with an update of '${name}'`
            : list.supportedBlocks
              ? "a list of blocks of several types"
              : `a list of blocks of one block, whose items have no type${list.maxVisibleBlocks ? `, of which at most ${list.maxVisibleBlocks} ${list.maxVisibleBlocks === 1 ? "is" : "are"} shown at a time` : ""}`;
        return `'${name}' is the '${schemaBlockName}' block, ${kind}`;
    };

    return `The root blocks: ${roots.map(describeRoot).join("; ")}. `;
}

/** The result of a block editing tool, counting the changes, which are unsaved. */
export function describeBlockEditResults({ results, unsavedIn }: { results: BlockEditResult[]; unsavedIn: string }) {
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
