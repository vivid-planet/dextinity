import type { BlockContext } from "../blocks/context/BlockContext";
import type { BlockInterface } from "../blocks/types";

export const describeType = (value: unknown): string => {
    if (value === null) {
        return "null";
    }
    return Array.isArray(value) ? "an array" : typeof value;
};

/** The agent's "props" argument, which the schema describes as an object but does not enforce as one. */
export function asBlockProps(props: unknown): Record<string, unknown> {
    if (props === null || typeof props !== "object" || Array.isArray(props)) {
        throw new Error(`"props" must be an object holding the block's fields, but was ${describeType(props)}.`);
    }
    return props as Record<string, unknown>;
}

// Block states can embed React elements and class instances, so nothing that walks them may walk into anything but
// plain data. A React element has a plain object's prototype, but can reach itself, e.g. the preview of a columns
// block's layout through the type of a styled component.
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
    if (value == null || typeof value !== "object" || Array.isArray(value) || "$$typeof" in value) {
        return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};

type AttachedBlock = { type: string; props?: unknown };

const isAttachedBlockList = (value: unknown): value is AttachedBlock[] =>
    Array.isArray(value) && value.every((item) => isPlainObject(item) && typeof item.type === "string");

const isOneOfBlockOutput = (value: Record<string, unknown>): boolean => "activeType" in value && isAttachedBlockList(value.attachedBlocks);

/**
 * The attached blocks of a one-of block are keyed by their type rather than ordered, and the admin keeps the variants that aren't
 * active, e.g. the external link of a link switched to an internal one, so that switching back restores them. They are merged by
 * type, as switching the type by hand does.
 */
function mergeAttachedBlocks(current: AttachedBlock[], patch: AttachedBlock[]): AttachedBlock[] {
    const merged = current.map((attachedBlock) => {
        const patchedBlock = patch.find(({ type }) => type === attachedBlock.type);
        if (!patchedBlock) {
            return attachedBlock;
        }
        return isPlainObject(patchedBlock.props)
            ? { ...attachedBlock, props: mergeBlockProps(attachedBlock.props, patchedBlock.props) }
            : patchedBlock;
    });
    const addedBlocks = patch.filter(({ type }) => !current.some((attachedBlock) => attachedBlock.type === type));
    return [...merged, ...addedBlocks];
}

/**
 * Merges the fields the agent supplied into the block's current saved shape, so it can change one
 * field without restating the whole block. Nested objects merge the same way, and so do the attached
 * blocks of a one-of block, by their type; everything else — arrays included — replaces what is
 * there, which is also the only way to shorten a list.
 */
export function mergeBlockProps(current: unknown, patch: Record<string, unknown>): Record<string, unknown> {
    const merged: Record<string, unknown> = isPlainObject(current) ? { ...current } : {};
    const isOneOfBlock = isOneOfBlockOutput(merged);

    for (const [fieldName, value] of Object.entries(patch)) {
        const currentValue = merged[fieldName];
        if (isOneOfBlock && fieldName === "attachedBlocks" && isAttachedBlockList(currentValue) && isAttachedBlockList(value)) {
            merged[fieldName] = mergeAttachedBlocks(currentValue, value);
        } else {
            merged[fieldName] = isPlainObject(value) && isPlainObject(currentValue) ? mergeBlockProps(currentValue, value) : value;
        }
    }
    return merged;
}

const listFields = (fields: readonly string[]): string => fields.map((field) => `"${field}"`).join(", ");

/**
 * A block converts the fields it declares and ignores the rest, so a field it does not have is
 * dropped on the way in rather than refused: the block keeps the content it had, and nothing says
 * so. That is what props built from the wrong block's schema look like from here, and the wrong
 * schema is easy to reach — "Media" and "StandaloneMedia" are both real blocks, and only the
 * latter is what a "media" block on the page is, so the name that suggests itself returns a real
 * schema instead of an error. Converting back is what makes the difference visible.
 *
 * Only the block's own fields are checked: the blocks nested inside it are not resolved here, so a
 * field that is wrong further down still passes.
 */
function findUnknownFields({
    block,
    state,
    givenFields,
}: {
    block: BlockInterface;
    state: unknown;
    givenFields: readonly string[];
}): { unknown: string[]; fields: string[] } | null {
    let output: unknown;
    try {
        output = block.state2Output(state);
    } catch {
        // The check is not worth failing a conversion that itself succeeded.
        return null;
    }

    if (!isPlainObject(output)) {
        return null;
    }

    const fields = Object.keys(output);
    return { unknown: givenFields.filter((field) => !fields.includes(field)), fields };
}

/**
 * A one-of block's `output2State` takes `activeType` as it is, so switching the type without an attachment of that type,
 * e.g. a link from internal to external, converts without an error and only fails once the admin renders the block.
 */
function findActiveTypeWithoutAttachment(state: unknown): { activeType: string; attachedTypes: string[] } | undefined {
    if (Array.isArray(state)) {
        for (const item of state) {
            const found = findActiveTypeWithoutAttachment(item);
            if (found) {
                return found;
            }
        }
        return undefined;
    }
    if (!isPlainObject(state)) {
        return undefined;
    }

    const { activeType, attachedBlocks } = state;
    if (typeof activeType === "string" && Array.isArray(attachedBlocks)) {
        const attachedTypes = attachedBlocks.map((attachedBlock) => (isPlainObject(attachedBlock) ? String(attachedBlock.type) : ""));
        if (!attachedTypes.includes(activeType)) {
            return { activeType, attachedTypes };
        }
    }

    for (const value of Object.values(state)) {
        const found = findActiveTypeWithoutAttachment(value);
        if (found) {
            return found;
        }
    }
    return undefined;
}

/**
 * Converts a block's saved shape into editor state.
 *
 * `output2State` also resolves references, e.g. fetching the DAM file behind a `damFileId`. The
 * conversion is the only structural check coming from the block definitions themselves, and it is a
 * weak one: the default implementation passes its input through unchanged, so field-level
 * correctness is not checked here and the API's validators remain the authority when the page is
 * saved. `isValid` is likewise too weak to refuse on, so it is reported as a warning.
 */
export async function toBlockState({
    block,
    blockName,
    schemaLookup,
    props,
    givenFields,
    blockContext,
}: {
    block: BlockInterface;
    /** Names the block for the agent, e.g. `the "heading" block inserted into "content"`. */
    blockName: string;
    /** How the agent gets the block's fields, see `describeSchemaLookup`. */
    schemaLookup: string;
    props: Record<string, unknown>;
    /** The fields the agent supplied, which an update merges into more than it passes on. */
    givenFields: readonly string[];
    blockContext: BlockContext;
}): Promise<{ state: unknown; warnings: string[] }> {
    let state: unknown;
    try {
        state = await block.output2State(props, blockContext);
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`The given props are not valid for ${blockName}: ${reason}. To get its fields, ${schemaLookup}.`);
    }

    const unknownFields = findUnknownFields({ block, state, givenFields });
    if (unknownFields && unknownFields.unknown.length > 0) {
        throw new Error(
            `${capitalize(blockName)} has no ${unknownFields.unknown.length === 1 ? "field" : "fields"} ${listFields(unknownFields.unknown)}, so what was passed for ${unknownFields.unknown.length === 1 ? "it" : "them"} would be dropped and the block would keep the content it has. Its fields are ${listFields(unknownFields.fields)}. ` +
                `Props built from another block's schema look like this — a block name that exists is not proof that it is the right one. To get its fields, ${schemaLookup}.`,
        );
    }

    const detached = findActiveTypeWithoutAttachment(state);
    if (detached) {
        throw new Error(
            `${capitalize(blockName)} has the "activeType" "${detached.activeType}", but its "attachedBlocks" ${detached.attachedTypes.length > 0 ? `only hold ${listFields(detached.attachedTypes)}` : "are empty"}. ` +
                `To switch the type, also pass "attachedBlocks" with an entry of the type "${detached.activeType}" and its props; the entries of the other types are kept. To get its fields, ${schemaLookup}.`,
        );
    }

    const warnings: string[] = [];
    if (!(await block.isValid(state))) {
        warnings.push(`${capitalize(blockName)} considers its content invalid, so it cannot be saved until it is corrected.`);
    }

    return { state, warnings };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
