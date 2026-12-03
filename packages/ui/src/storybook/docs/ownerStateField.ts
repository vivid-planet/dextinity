import type { SlotDefinition } from "./slotDefinition";

export type OwnerStateField = {
    name: string;
    /** In TypeScript, e.g. `"contained" | "outlined" | "text"`. */
    type: string;
    /** In Markdown. */
    description: string | undefined;
    /** The component whose owner state the field comes from, when it is another component's, such as `Field`. */
    from: OwnerStateSource | undefined;
};

export type OwnerStateSource = {
    component: string;
    /** The id of the component's docs entry, as the MCP server lists it, without `--docs`. */
    docsId: string | undefined;
};

export function isOwnerStateFieldList(value: unknown): value is OwnerStateField[] {
    return (
        Array.isArray(value) &&
        value.every(
            (field) =>
                typeof field === "object" &&
                field !== null &&
                "name" in field &&
                typeof field.name === "string" &&
                "type" in field &&
                typeof field.type === "string",
        )
    );
}

/**
 * Where the owner state reaches the user: the root's `data-*` attributes and, when a slot has them, functions in `slotProps`.
 */
export function ownerStateIntroductionOf(slots: SlotDefinition[]) {
    const dataAttributes =
        "Each field is also a `data-*` attribute on the root, named after the field in lowercase. A boolean field's attribute is there only when it is `true`.";
    const slotPropsFunctions = "Functions in `slotProps` receive these fields as their argument.";
    return slots.some((slot) => slot.slotProps === "objectOrFunction") ? `${dataAttributes} ${slotPropsFunctions}` : dataAttributes;
}
