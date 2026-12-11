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

it("lists the slots that only `slotProps` has, with the component or Base UI part that their props are for", () => {
    const slots = slotsOf("dialog/__stories__/Dialog.stories.tsx");

    expect(slots).toContainEqual(
        expect.objectContaining({
            name: "backdrop",
            element: { kind: "baseUiPart", name: "Dialog.Backdrop", docsUrl: "https://base-ui.com/react/components/dialog#backdrop" },
        }),
    );
    expect(slots).toContainEqual(
        expect.objectContaining({
            name: "closeButton",
            element: { kind: "component", name: "IconButton", docsId: "building-blocks-buttons-iconbutton" },
        }),
    );
});

it("follows a type alias in the same file to the Base UI part that it wraps", () => {
    expect(slotsOf("segmentedControl/__stories__/SegmentedControl.stories.tsx")).toContainEqual(
        expect.objectContaining({
            name: "option",
            element: { kind: "baseUiPart", name: "Radio.Root", docsUrl: "https://base-ui.com/react/components/radio-group#root" },
        }),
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
