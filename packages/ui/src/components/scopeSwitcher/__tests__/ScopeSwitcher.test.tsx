import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ScopeSwitcher, type ScopeSwitcherDimension } from "../ScopeSwitcher";

const dimensions: ScopeSwitcherDimension[] = [
    { key: "country", label: "Country", options: [{ value: "at", label: "Austria", shortLabel: "AT" }] },
    { key: "language", label: "Language", options: [{ value: "de", label: "German" }] },
];

afterEach(cleanup);

describe("ScopeSwitcher render contract", () => {
    it("names the trigger after the scope and renders the long and the short form as parts", () => {
        render(<ScopeSwitcher dimensions={dimensions} value={["at", "de"]} onChange={vi.fn()} open={false} onOpenChange={vi.fn()} />);

        const trigger = screen.getByRole("button", { name: "Change scope: Austria · German" });
        expect(trigger.className).toContain("dextinityScopeSwitcher");
        expect(trigger.dataset.searchable).toBe("");
        expect(trigger.querySelector(".dextinityScopeSwitcher__longText")?.textContent).toBe("Austria · German");
        expect(trigger.querySelector(".dextinityScopeSwitcher__shortText")?.textContent).toBe("AT · German");
    });

    it("leaves out the searchable attribute without search", () => {
        render(
            <ScopeSwitcher dimensions={dimensions} value={["at", "de"]} onChange={vi.fn()} open={false} onOpenChange={vi.fn()} searchable={false} />,
        );

        expect(screen.getByRole("button").hasAttribute("data-searchable")).toBe(false);
    });
});

const phoneDimensions: ScopeSwitcherDimension[] = [
    {
        key: "country",
        label: "Country",
        options: [
            { value: "at", label: "Austria" },
            { value: "ch", label: "Switzerland" },
        ],
    },
    {
        key: "language",
        label: "Language",
        options: [
            { value: "de", label: "German" },
            { value: "fr", label: "French" },
        ],
    },
];

function phoneMatchMedia(query: string) {
    return {
        matches: query === "(width < 600px)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    } as unknown as MediaQueryList;
}

describe("ScopeSwitcher on phones", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("shows one dimension at a time and changes the scope only after the last", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        const onChange = vi.fn();
        const onOpenChange = vi.fn();
        render(<ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={onChange} open onOpenChange={onOpenChange} />);

        expect(screen.getByRole("button", { name: "Change scope: Austria · German" }).dataset.stepbystep).toBe("");
        expect(screen.queryByRole("group", { name: "Language" })).toBeNull();
        act(() => screen.getByRole("button", { name: "Switzerland" }).click());
        expect(onChange).not.toHaveBeenCalled();

        act(() => screen.getByRole("button", { name: "Back" }).click());
        expect(screen.getByRole("group", { name: "Country" })).toBeTruthy();
        act(() => screen.getByRole("button", { name: "Switzerland" }).click());
        act(() => screen.getByRole("button", { name: "French" }).click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(["ch", "fr"]);
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });
});
