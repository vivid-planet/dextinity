import { join } from "node:path";

import { expect, it } from "vitest";

import { componentOverrideApiOf } from "../../../.storybook/componentOverrideApi";

const componentsDirectory = join(import.meta.dirname, "../../components");

function slotsOf(storyFile: string) {
    return componentOverrideApiOf(join(componentsDirectory, storyFile))?.slots;
}

function ownerStateOf(storyFile: string) {
    return componentOverrideApiOf(join(componentsDirectory, storyFile))?.ownerState;
}

it("lists the slots that `slots` can replace, with the default element of their `@defaultValue`", () => {
    expect(slotsOf("button/__stories__/Button.stories.tsx")).toContainEqual({
        name: "loadingSpinner",
        element: "`Spinner`",
        replaceable: true,
        slotProps: "objectOrFunction",
        description: undefined,
    });
});

it("lists the slots that only `slotProps` can change, with the element or component that their props are for", () => {
    const slots = slotsOf("dialog/__stories__/Dialog.stories.tsx");

    expect(slots).toContainEqual({
        name: "backdrop",
        element: "`BaseDialog.Backdrop`",
        replaceable: false,
        slotProps: "objectOrFunction",
        description: "Props for the `backdrop` slot, which dims the page.",
    });
    expect(slots).toContainEqual({
        name: "closeButton",
        element: "`IconButton`",
        replaceable: false,
        slotProps: "object",
        description: undefined,
    });
});

it("lists the owner state with the values of the types in the same file that only list values", () => {
    const ownerState = ownerStateOf("statTile/__stories__/StatTile.stories.tsx");

    expect(ownerState).toContainEqual({
        name: "trend",
        type: '"up" | "down" | "flat" | undefined',
        description: "See the `trend` prop.",
        from: undefined,
    });
});

it("lists the fields of an owner state that it combines from another component, with that component's docs entry", () => {
    expect(ownerStateOf("select/__stories__/Select.stories.tsx")).toContainEqual({
        name: "disabled",
        type: "boolean",
        description: undefined,
        from: { component: "Field", docsId: "building-blocks-form-fields-field" },
    });
});
