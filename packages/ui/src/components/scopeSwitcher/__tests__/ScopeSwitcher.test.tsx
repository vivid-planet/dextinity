import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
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

const scopes = [
    ["at", "de"],
    ["ch", "fr"],
];

describe("ScopeSwitcher with limited scopes", () => {
    it("leaves out options without a scope and takes the closest scope when the other values don't fit", () => {
        const onChange = vi.fn();
        render(<ScopeSwitcher dimensions={phoneDimensions} scopes={scopes} value={["at", "de"]} onChange={onChange} open onOpenChange={vi.fn()} />);

        expect(screen.getAllByRole("radio").map((option) => option.textContent)).toEqual(["Austria", "Switzerland", "German"]);
        act(() => screen.getByRole("radio", { name: "Switzerland" }).click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(["ch", "fr"]);
    });

    it("finds only the scopes in the search and the recent ones", () => {
        const recent = [
            ["ch", "fr"],
            ["ch", "de"],
        ];
        render(
            <ScopeSwitcher
                dimensions={phoneDimensions}
                scopes={scopes}
                recent={recent}
                value={["at", "de"]}
                onChange={vi.fn()}
                open
                onOpenChange={vi.fn()}
            />,
        );

        expect(screen.getByRole("group", { name: "Recent" }).querySelectorAll("button")).toHaveLength(1);
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "sw" } });
        expect(screen.getByRole("button", { name: "Switzerland · French" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Switzerland · German" })).toBeNull();
    });

    it("comes back to the values of the later dimensions after passing an option that lacks them", () => {
        const countries = ["at", "de", "ch"].map((country) => ({ value: country, label: country }));
        const languages = ["de", "fr"].map((language) => ({ value: language, label: language }));
        function StatefulScopeSwitcher() {
            const [value, setValue] = useState(["at", "fr"]);
            return (
                <ScopeSwitcher
                    dimensions={[
                        { key: "country", label: "Country", options: countries },
                        { key: "language", label: "Language", options: languages },
                    ]}
                    scopes={[
                        ["at", "fr"],
                        ["de", "de"],
                        ["ch", "de"],
                        ["ch", "fr"],
                    ]}
                    value={value}
                    onChange={setValue}
                    open
                    onOpenChange={vi.fn()}
                />
            );
        }
        render(<StatefulScopeSwitcher />);

        const country = within(screen.getByRole("radiogroup", { name: "Country" }));
        act(() => country.getByRole("radio", { name: "de" }).click());
        expect(screen.getByRole("button", { name: "Change scope: de · de", hidden: true })).toBeTruthy();
        act(() => country.getByRole("radio", { name: "ch" }).click());
        expect(screen.getByRole("button", { name: "Change scope: ch · fr", hidden: true })).toBeTruthy();
    });

    it("shows the columns again when it reopens after a search", () => {
        function StatefulScopeSwitcher() {
            const [open, setOpen] = useState(true);
            return <ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={vi.fn()} open={open} onOpenChange={setOpen} />;
        }
        render(<StatefulScopeSwitcher />);

        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "sw fr" } });
        act(() => screen.getByRole("button", { name: "Switzerland · French" }).click());
        act(() => screen.getByRole("button", { name: /^Change scope/ }).click());
        expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("");
        expect(screen.getAllByRole("radiogroup")).toHaveLength(2);
    });
});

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

    it("shows only the options that exist together with the picked ones", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        const onChange = vi.fn();
        render(<ScopeSwitcher dimensions={phoneDimensions} scopes={scopes} value={["at", "de"]} onChange={onChange} open onOpenChange={vi.fn()} />);

        act(() => screen.getByRole("button", { name: "Switzerland" }).click());
        expect(screen.queryByRole("button", { name: "German" })).toBeNull();
        act(() => screen.getByRole("button", { name: "French" }).click());
        expect(onChange).toHaveBeenCalledExactlyOnceWith(["ch", "fr"]);
    });

    it("starts a reopened picker from the scope picked last", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        function StatefulScopeSwitcher() {
            const [value, setValue] = useState(["at", "de"]);
            const [open, setOpen] = useState(true);
            return <ScopeSwitcher dimensions={phoneDimensions} value={value} onChange={setValue} open={open} onOpenChange={setOpen} />;
        }
        render(<StatefulScopeSwitcher />);

        act(() => screen.getByRole("button", { name: "Switzerland" }).click());
        act(() => screen.getByRole("button", { name: "French" }).click());
        act(() => screen.getByRole("button", { name: "Change scope: Switzerland · French" }).click());
        expect(screen.getByRole("button", { name: "Switzerland" }).getAttribute("aria-current")).toBe("true");
        expect(screen.getByRole("button", { name: "Austria" }).hasAttribute("aria-current")).toBe(false);
    });

    it("moves the focus to the options of the first dimension when going back to it", () => {
        vi.stubGlobal("matchMedia", phoneMatchMedia);
        render(<ScopeSwitcher dimensions={phoneDimensions} value={["at", "de"]} onChange={vi.fn()} open onOpenChange={vi.fn()} />);

        act(() => screen.getByRole("button", { name: "Switzerland" }).click());
        act(() => screen.getByRole("button", { name: "Back" }).click());
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Switzerland" }));
    });
});
