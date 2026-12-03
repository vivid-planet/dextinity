import { join } from "node:path";

import { expect, it } from "vitest";

import { componentOverrideApiOf } from "../../../.storybook/componentOverrideApi";

const componentsDirectory = join(import.meta.dirname, "../../components");

function slotsOf(storyFile: string) {
    return componentOverrideApiOf(join(componentsDirectory, storyFile))?.slots;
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
