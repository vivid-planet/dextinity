import { type FormApi, getIn } from "final-form";

import type { BlockContext } from "../blocks/context/BlockContext";
import type { BlockInterface } from "../blocks/types";
import type { AiModeOpenedPageState, AiModeTool } from "./AiModeToolsets";
import { createAiModeEditBlocksTool } from "./blockEditTool";
import type { AiModeBlockRoot } from "./blockRoutes";
import { summarizeBlockStateForAiMode } from "./blockStateSummary";
import { isIsoDate, toLocalIsoDate } from "./isoDate";

type FormValues = Record<string, unknown>;

type ReferenceOption = Record<string, unknown> & { id: string };

export const getAiModeFormToolsetId = (entityName: string) => `${entityName}_form`;

/**
 * Whether the form of the entity with the ID is open, or with an ID of null, the form for a new one, for `isOpen` of `waitForOpenedPage`.
 *
 * @experimental
 */
export const isAiModeFormOpen = ({ toolsets }: AiModeOpenedPageState, { entityName, id }: { entityName: string; id: string | null }) =>
    toolsets.some((toolset) => toolset.id === getAiModeFormToolsetId(entityName) && toolset.context?.id === id);

/**
 * A field of a form the AI Mode reads and changes.
 *
 * @experimental
 */
export type AiModeFormField = {
    /** The field's name in the form, also a nested one, e.g. "address.street". */
    name: string;
    label: string;
    /** What the agent needs to know to fill the field in that its type and label don't say, e.g. the format of a number. */
    description?: string;
} & (
    | { type: "text" }
    | { type: "date" }
    | { type: "boolean" }
    | { type: "select"; options: Array<{ value: string; label: string }> }
    | { type: "multiSelect"; options: Array<{ value: string; label: string }> }
    /**
     * A select of other entities, such as `AsyncSelectField`, whose value is the selected option object, or a list of
     * them. The agent lists the options with `get_<entity>_form_options` and sets the field by their IDs.
     */
    | {
          type: "reference";
          multiple?: boolean;
          /** Loads the options, as the field does. Receives the form values, which some options depend on. */
          loadOptions: (values: FormValues) => Promise<ReferenceOption[]>;
          getOptionLabel: (option: ReferenceOption) => string;
      }
    /**
     * A block, e.g. an image, a link, or the content of a news article. With its name in block-meta, the agent changes it with
     * `edit_<entity>_form_blocks`; without it, the agent can only read it.
     */
    | {
          type: "block";
          block: BlockInterface;
          /** The block's name in block-meta, where the agent looks up the block schemas, e.g. "NewsContent" for `NewsContentBlock`. */
          schemaBlockName?: string;
      }
);

type SettableField = Extract<AiModeFormField, { type: "text" | "date" | "boolean" | "select" | "multiSelect" | "reference" }>;
type ReferenceField = Extract<AiModeFormField, { type: "reference" }>;
type SelectField = Extract<AiModeFormField, { type: "select" | "multiSelect" }>;
type BlockField = Extract<AiModeFormField, { type: "block" }>;
type EditableBlockField = BlockField & { schemaBlockName: string };

const isSettable = (field: AiModeFormField): field is SettableField => field.type !== "block";

const describeOptions = (options: Array<{ value: string; label: string }>) => options.map(({ value, label }) => `${value} (${label})`).join(", ");

function getValueSchema(field: SettableField, entityName: string): Record<string, unknown> {
    const describe = (text: string) => [`${field.label}, ${text}`, field.description].filter(Boolean).join(" ");

    switch (field.type) {
        case "date":
            return { type: "string", description: describe("as a date in the format YYYY-MM-DD.") };
        case "boolean":
            return { type: "boolean", description: describe("true or false.") };
        case "select":
            return {
                type: "string",
                enum: field.options.map(({ value }) => value),
                description: describe(`one of: ${describeOptions(field.options)}.`),
            };
        case "multiSelect":
            return {
                type: "array",
                items: { type: "string", enum: field.options.map(({ value }) => value) },
                description: describe(`a list of: ${describeOptions(field.options)}. The list replaces the current one.`),
            };
        case "reference":
            return field.multiple
                ? {
                      type: "array",
                      items: { type: "string" },
                      description: describe(
                          `a list of the IDs of options that get_${entityName}_form_options lists. The list replaces the current one.`,
                      ),
                  }
                : {
                      type: ["string", "null"],
                      description: describe(`the ID of an option that get_${entityName}_form_options lists, or null to clear it.`),
                  };
        default:
            return { type: "string", description: describe("a text.") };
    }
}

/** Checks a value and converts it to the form's value, or returns why it doesn't fit. */
async function toFormValue(
    field: SettableField,
    value: unknown,
    values: FormValues,
    entityName: string,
): Promise<{ value: unknown } | { problem: string }> {
    const options = "options" in field ? field.options.map((option) => option.value) : [];

    switch (field.type) {
        case "boolean":
            return typeof value === "boolean" ? { value } : { problem: `"${field.name}" must be true or false.` };
        case "multiSelect":
            if (!Array.isArray(value) || !value.every((item) => typeof item === "string" && options.includes(item))) {
                return { problem: `"${field.name}" must be a list of: ${options.join(", ")}.` };
            }
            return { value };
        case "reference": {
            if (!field.multiple && value === null) {
                return { value: null };
            }
            const ids = field.multiple ? value : [value];
            if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
                return { problem: `"${field.name}" must be ${field.multiple ? "a list of IDs" : "an ID or null"}.` };
            }
            const loadedOptions = await field.loadOptions(values);
            const selected = ids.map((id) => loadedOptions.find((option) => option.id === id));
            const unknownIndex = selected.findIndex((option) => option === undefined);
            if (unknownIndex !== -1) {
                return {
                    problem: `"${ids[unknownIndex]}" is no option of "${field.name}". List the options with get_${entityName}_form_options; they depend on the form's current values, not on other values of this call.`,
                };
            }
            return { value: field.multiple ? selected : selected[0] };
        }
        default:
            break;
    }

    if (typeof value !== "string") {
        return { problem: `"${field.name}" must be a string.` };
    }
    if (field.type === "date" && !isIsoDate(value)) {
        return { problem: `"${field.name}" must be an existing date in the format YYYY-MM-DD, but is "${value}".` };
    }
    if (field.type === "select" && !options.includes(value)) {
        return { problem: `"${field.name}" must be one of: ${options.join(", ")}, but is "${value}".` };
    }
    return { value };
}

/**
 * The value as the agent reads it: a summary for a block, the ID and label of a selected option, the value and label of
 * a selected select option, and a date as set_<entity>_form_values takes it.
 */
function summarizeValue(field: AiModeFormField, value: unknown) {
    if (field.type === "date") {
        return toLocalIsoDate(value);
    }
    if (field.type === "select" || field.type === "multiSelect") {
        const findOption = (optionValue: unknown) => field.options.find((candidate) => candidate.value === optionValue);
        const summarizeOption = (optionValue: unknown) => {
            const option = findOption(optionValue);
            return option ? { value: option.value, label: option.label } : optionValue;
        };
        if (Array.isArray(value)) {
            return value.map(summarizeOption);
        }
        if (findOption(value) === undefined && (value === undefined || value === null || value === "")) {
            return null;
        }
        return summarizeOption(value);
    }
    if (field.type === "block") {
        return summarizeBlockStateForAiMode(field.block, value, { route: field.name });
    }
    if (field.type === "reference") {
        const summarizeOption = (option: ReferenceOption) => ({ id: option.id, label: field.getOptionLabel(option) });
        if (Array.isArray(value)) {
            return value.map(summarizeOption);
        }
        return value ? summarizeOption(value as ReferenceOption) : null;
    }
    return value;
}

/**
 * The tools of an entity's create or edit form: `get_<entity>_form_state` and `set_<entity>_form_values`, for a form with a
 * reference or select field `get_<entity>_form_options`, and for a form with a block field `edit_<entity>_form_blocks`. Like
 * `edit_page_blocks`, they change the form as unsaved changes, which the user saves.
 */
export function createFormTools({
    entityName,
    entityLabel,
    fields,
    form,
    blockContext,
    isBlockInsertable = () => true,
}: {
    /** Names the tools, in snake case, e.g. "news" or "product_variant". */
    entityName: string;
    /** Names the entity in the tool descriptions, e.g. "news article". */
    entityLabel: string;
    fields: AiModeFormField[];
    form: FormApi<FormValues>;
    blockContext: BlockContext;
    /** Whether a block may be inserted in the current content scope, as `isBlockSupported` of the blocks config decides. */
    isBlockInsertable?: (block: BlockInterface) => boolean;
}): AiModeTool[] {
    const settableFields = fields.filter(isSettable);
    const blockFields = fields.filter((field): field is BlockField => field.type === "block");
    const editableBlockFields = blockFields.filter((field): field is EditableBlockField => field.schemaBlockName !== undefined);
    const readOnlyBlockFields = blockFields.filter((field) => field.schemaBlockName === undefined);
    const referenceFields = fields.filter((field): field is ReferenceField => field.type === "reference");
    const selectFields = fields.filter((field): field is SelectField => field.type === "select" || field.type === "multiSelect");
    const dateFields = fields.filter((field) => field.type === "date");
    const optionFields = [...referenceFields, ...selectFields];
    const listNames = (list: AiModeFormField[]) => list.map(({ name }) => name).join(", ");

    return [
        {
            name: `get_${entityName}_form_state`,
            description:
                `Get the live state of the ${entityLabel} form open in the admin: the value of every field, including unsaved changes, which fields the user changed, and which are invalid. ` +
                `The fields are: ${fields.map(({ name, label }) => `${name} (${label})`).join(", ")}. ${
                    blockFields.length > 0
                        ? `The block fields (${listNames(blockFields)}) are summarized: their structure with the route of every block in a list, the fields of every block by name, the texts that aren't a field, files, and links. `
                        : ""
                }${referenceFields.length > 0 ? `The fields ${listNames(referenceFields)} have the ID and label of the selected option. ` : ""}${
                    selectFields.length > 0
                        ? `The fields ${listNames(selectFields)} have the value and label of the selected options; get_${entityName}_form_options lists all their options. `
                        : ""
                }${
                    dateFields.length > 0
                        ? `The fields ${listNames(dateFields)} are dates in the format YYYY-MM-DD, as the user sees them in the form and as set_${entityName}_form_values takes them. `
                        : ""
                }To change the fields, use set_${entityName}_form_values.`,
            inputSchema: { type: "object", properties: {} },
            readOnlyHint: true,
            handler: () => {
                const { values, dirtyFields, errors = {} } = form.getState();
                return {
                    values: Object.fromEntries(fields.map((field) => [field.name, summarizeValue(field, getIn(values, field.name))])),
                    changedFields: Object.keys(dirtyFields).filter((name) => dirtyFields[name]),
                    invalidFields: Object.keys(errors),
                };
            },
        },
        ...(optionFields.length > 0
            ? [
                  {
                      name: `get_${entityName}_form_options`,
                      description: `List the options of a field of the ${entityLabel} form that has options (${listNames(optionFields)}), with their labels and what set_${entityName}_form_values takes: ${
                          referenceFields.length > 0 ? `the IDs of the options of ${listNames(referenceFields)}, ` : ""
                      }${selectFields.length > 0 ? `the values of the options of ${listNames(selectFields)}, ` : ""}by which the field is set.`,
                      inputSchema: {
                          type: "object",
                          properties: { field: { type: "string", enum: optionFields.map(({ name }) => name) } },
                          required: ["field"],
                      },
                      readOnlyHint: true,
                      handler: async (args: Record<string, unknown>) => {
                          const field = optionFields.find((candidate) => candidate.name === args.field);
                          if (!field) {
                              throw new Error(`"${String(args.field)}" is no field with options. These have: ${listNames(optionFields)}.`);
                          }
                          if (field.type !== "reference") {
                              return field.options.map(({ value, label }) => ({ value, label }));
                          }
                          const options = await field.loadOptions(form.getState().values);
                          return options.map((option) => ({ id: option.id, label: field.getOptionLabel(option) }));
                      },
                  } satisfies AiModeTool,
              ]
            : []),
        {
            name: `set_${entityName}_form_values`,
            description:
                `Change fields of the ${entityLabel} form open in the admin. Use this whenever the user asks for a field of the ${entityLabel} to be written or changed, e.g. to write a title or pick a category, rather than writing the value into the chat. ` +
                `The chat asks the user to approve every call before it runs, so call the tool instead of asking for permission in the chat first. ` +
                `The values are set as unsaved changes, exactly as if the user had typed them, so the user sees them in the form, and saves or discards them; afterwards, tell the user briefly what was changed and that it still has to be saved. ` +
                `Pass only the fields to change. All of them are set, or none is when one doesn't fit.${
                    editableBlockFields.length > 0
                        ? ` Change the block fields (${listNames(editableBlockFields)}) with edit_${entityName}_form_blocks.`
                        : ""
                }${readOnlyBlockFields.length > 0 ? ` The fields ${listNames(readOnlyBlockFields)} can't be changed.` : ""}`,
            inputSchema: {
                type: "object",
                properties: {
                    values: {
                        type: "object",
                        properties: Object.fromEntries(settableFields.map((field) => [field.name, getValueSchema(field, entityName)])),
                        additionalProperties: false,
                        description: "The new values, by field name.",
                    },
                },
                required: ["values"],
            },
            readOnlyHint: false,
            handler: async (args) => {
                const values = args.values;
                if (typeof values !== "object" || values === null || Array.isArray(values)) {
                    throw new Error(`set_${entityName}_form_values requires "values", an object of the new values by field name.`);
                }

                const entries = Object.entries(values);
                const unknownName = entries.map(([name]) => name).find((name) => !settableFields.some((field) => field.name === name));
                if (unknownName !== undefined) {
                    throw new Error(
                        `"${unknownName}" is no field this tool can set. It can set: ${listNames(settableFields)}. No field was changed.`,
                    );
                }

                // A reference loads its options for the form's current values, not for other values of the same call: the
                // form may reset a reference when a field it depends on changes, e.g. the manufacturer when the country does.
                const valuesBeforeLoading = form.getState().values;
                const formValues: Array<[string, unknown]> = [];
                for (const field of settableFields.filter(({ name }) => name in values)) {
                    const result = await toFormValue(field, (values as FormValues)[field.name], valuesBeforeLoading, entityName);
                    if ("problem" in result) {
                        throw new Error(`${result.problem} No field was changed.`);
                    }
                    formValues.push([field.name, result.value]);
                }

                // The options were loaded for the values before the call, e.g. the manufacturers of the country then selected.
                if (form.getState().values !== valuesBeforeLoading) {
                    throw new Error(
                        `The ${entityLabel} form changed while the options were loaded. No field was changed. Read the form state with get_${entityName}_form_state and try again.`,
                    );
                }
                form.batch(() => {
                    for (const [name, value] of formValues) {
                        form.change(name, value);
                    }
                });

                return `Set ${entries.map(([name]) => name).join(", ")} in the ${entityLabel} form. The changes are unsaved — the user has to save the form.`;
            },
        },
        ...(editableBlockFields.length > 0
            ? [
                  createEditFormBlocksTool({
                      entityName,
                      entityLabel,
                      blockFields: editableBlockFields,
                      form,
                      blockContext,
                      isBlockInsertable,
                  }),
              ]
            : []),
    ];
}

function createEditFormBlocksTool({
    entityName,
    entityLabel,
    blockFields,
    form,
    blockContext,
    isBlockInsertable,
}: {
    entityName: string;
    entityLabel: string;
    blockFields: EditableBlockField[];
    form: FormApi<FormValues>;
    blockContext: BlockContext;
    isBlockInsertable: (block: BlockInterface) => boolean;
}): AiModeTool {
    const roots: AiModeBlockRoot[] = blockFields.map(({ name, block, schemaBlockName }) => ({ name, block, schemaBlockName }));

    return createAiModeEditBlocksTool({
        name: `edit_${entityName}_form_blocks`,
        description:
            `Change the block fields of the ${entityLabel} form open in the admin (${blockFields.map(({ name, label }) => `${name} (${label})`).join(", ")}): insert, update, remove, move, hide, and show their blocks, and update the fields of any block, however deeply it is nested. ` +
            "Use this tool whenever the user asks for anything in them to be written, changed, or rearranged.",
        contentName: `the ${entityLabel} form`,
        stateToolName: `get_${entityName}_form_state`,
        roots,
        isBlockInsertable,
        blockContext,
        getStates: () => Object.fromEntries(roots.map(({ name }) => [name, getIn(form.getState().values, name)])),
        updateStates: (changedStates) =>
            form.batch(() => {
                for (const [name, state] of Object.entries(changedStates)) {
                    form.change(name, state);
                }
            }),
    });
}
