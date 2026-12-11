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

it("lists the slots of `slots` with the default element of their `@defaultValue`, linked to its docs page", () => {
    expect(slotsOf("button/__stories__/Button.stories.tsx")).toContainEqual(
        expect.objectContaining({
            name: "loadingSpinner",
            element: { kind: "component", name: "Spinner", docsId: "building-blocks-loading-save-state-spinner" },
        }),
    );
});

it("links a Base UI part named in `@defaultValue` to its section on Base UI's docs page", () => {
    expect(slotsOf("segmentedControl/__stories__/SegmentedControl.stories.tsx")).toContainEqual(
        expect.objectContaining({
            name: "option",
            element: { kind: "baseUiPart", name: "Radio.Root", docsUrl: "https://base-ui.com/react/components/radio-group#root" },
        }),
    );
});

it("lists the root with the element of the `@defaultValue` of its `slotProps`", () => {
    expect(slotsOf("input/__stories__/Input.stories.tsx")).toContainEqual(
        expect.objectContaining({ name: "root", element: { kind: "htmlElement", name: "div" } }),
    );
});

it("lists the owner state with the values of the types in the same file that only list values", () => {
    expect(ownerStateOf("statTile/__stories__/StatTile.stories.tsx")).toContainEqual(
        expect.objectContaining({ name: "trend", type: '"up" | "down" | "flat" | undefined' }),
    );
});

it("lists the fields of an owner state that it combines from another component, with that component's docs entry", () => {
    expect(ownerStateOf("select/__stories__/Select.stories.tsx")).toContainEqual(
        expect.objectContaining({ name: "disabled", from: { component: "Field", docsId: "building-blocks-form-fields-field" } }),
    );
});
