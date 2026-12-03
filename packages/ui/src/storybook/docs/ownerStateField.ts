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
