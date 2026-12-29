import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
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

function pickOption(level: RegExp, option: RegExp) {
    act(() => screen.getByRole("button", { name: level }).click());
    act(() => screen.getByRole("button", { name: option }).click());
}

describe("ScopeSwitcher on phones", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("collects the changes of all dimensions and applies them together", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        const onChange = vi.fn();
        const onOpenChange = vi.fn();
        render(<ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={onChange} open onOpenChange={onOpenChange} />);

        expect(screen.getByRole<HTMLButtonElement>("button", { name: "Switch" }).disabled).toBe(true);
        pickOption(/Country/, /Switzerland/);
        expect(screen.getByRole("button", { name: /Country/ }).textContent).toContain("Changed");
        expect(screen.getByRole("button", { name: /Language/ }).textContent).not.toContain("Changed");
        pickOption(/Language/, /French/);
        expect(onChange).not.toHaveBeenCalled();

        act(() => screen.getByRole("button", { name: "Switch to Switzerland · French" }).click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(["ch", "fr"]);
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("goes back to all dimensions without a change", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        render(<ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={vi.fn()} open onOpenChange={vi.fn()} />);

        act(() => screen.getByRole("button", { name: /Language/ }).click());
        expect(screen.getByRole("dialog", { name: "Language" })).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "German" }));
        act(() => screen.getByRole("button", { name: "All levels" }).click());
        expect(document.activeElement).toBe(screen.getByRole("button", { name: /Language/ }));
        expect(screen.getByRole<HTMLButtonElement>("button", { name: "Switch" }).disabled).toBe(true);
    });

    it("discards the changes when it closes", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        const onChange = vi.fn();
        function picker(open: boolean) {
            return <ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={onChange} open={open} onOpenChange={vi.fn()} />;
        }
        const { rerender } = render(picker(true));

        pickOption(/Country/, /Switzerland/);
        rerender(picker(false));
        rerender(picker(true));
        expect(screen.getByRole("button", { name: /Country/ }).textContent).toContain("Austria");
        expect(onChange).not.toHaveBeenCalled();
    });

    it("switches to a recent scope at once", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        const onChange = vi.fn();
        render(
            <ScopeSwitcher
                dimensions={phoneDimensions}
                value={["at", "de"]}
                onChange={onChange}
                open
                onOpenChange={vi.fn()}
                recent={[["ch", "fr"]]}
            />,
        );

        act(() => screen.getByRole("button", { name: "Switzerland · French" }).click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(["ch", "fr"]);
    });

    it("returns the focus to the trigger when it closes, also when the tap didn't focus it", async () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        function picker(open: boolean) {
            return <ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={vi.fn()} open={open} onOpenChange={vi.fn()} />;
        }
        const { rerender } = render(picker(false));

        rerender(picker(true));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog")));
        rerender(picker(false));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: /Change scope/ })));
    });
});
