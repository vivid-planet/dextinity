export type OwnerStateField = {
    name: string;
    /** In TypeScript, e.g. `"contained" | "outlined" | "text"`. */
    type: string;
    /** In Markdown. */
    description: string | undefined;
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
