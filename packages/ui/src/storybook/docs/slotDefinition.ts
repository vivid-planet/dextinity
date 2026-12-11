export type SlotElement =
    | { kind: "htmlElement"; name: string }
    | { kind: "component"; name: string; docsId: string | undefined }
    | { kind: "baseUiPart"; name: string; docsUrl: string }
    /** A `@defaultValue` that is more than a name, such as `` `Icon` named `info` ``, in Markdown. */
    | { kind: "text"; markdown: string };

export type SlotDefinition = {
    name: string;
    element: SlotElement | undefined;
    slotProps: "objectOrFunction" | "object" | "none";
    /** In Markdown. */
    description: string | undefined;
};

const slotPropsKinds = new Set(["objectOrFunction", "object", "none"]);

export function isSlotDefinitionList(value: unknown): value is SlotDefinition[] {
    return (
        Array.isArray(value) &&
        value.every(
            (slot) =>
                typeof slot === "object" &&
                slot !== null &&
                "name" in slot &&
                typeof slot.name === "string" &&
                "slotProps" in slot &&
                slotPropsKinds.has(slot.slotProps),
        )
    );
}

const slotPropsNotes = {
    objectOrFunction: undefined,
    object: "Its `slotProps` take only an object, not a function of the owner state.",
    none: "Has no `slotProps`.",
} satisfies Record<SlotDefinition["slotProps"], string | undefined>;

export function slotTextOf({ description, slotProps }: SlotDefinition) {
    return [description, slotPropsNotes[slotProps]].filter(Boolean).join(" ");
}
