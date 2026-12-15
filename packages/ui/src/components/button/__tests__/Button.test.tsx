import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Button } from "../Button";

/**
 * Compile-time contract for slot-prop typing. Never rendered — it exists so
 * `tsc` fails if the typing regresses.
 */
export function ButtonSlotPropsTypeContract() {
    const icon = <span />;
    return (
        <>
            {/* The chosen element flows into slotProps: an anchor slot accepts `href`, no cast. */}
            <Button slots={{ startIcon: "a" }} slotProps={{ startIcon: { href: "/x" } }} startIcon={icon} />
            {/* Two slots infer their elements independently from one `slots` literal. */}
            <Button
                slots={{ startIcon: "a", endIcon: "button" }}
                slotProps={{ startIcon: { href: "/x" }, endIcon: { type: "submit" } }}
                startIcon={icon}
                endIcon={icon}
            />
            <Button
                slots={{ startIcon: "a" }}
                slotProps={{
                    // @ts-expect-error an anchor slot's href must be a string
                    startIcon: { href: 123 },
                }}
                startIcon={icon}
            />
            <Button
                slotProps={{
                    // @ts-expect-error the default span slot has no href
                    startIcon: { href: "/x" },
                }}
                startIcon={icon}
            />
        </>
    );
}

afterEach(cleanup);

describe("Button owner state", () => {
    it("emits the variant, color, and size as data attributes, with their defaults when unset", () => {
        render(
            <>
                <Button>Save</Button>
                <Button variant="outlined" color="error" size="small">
                    Delete
                </Button>
            </>,
        );

        const save = screen.getByRole("button", { name: "Save" });
        expect([save.dataset.variant, save.dataset.color, save.dataset.size]).toStrictEqual(["contained", "primary", "default"]);
        const remove = screen.getByRole("button", { name: "Delete" });
        expect([remove.dataset.variant, remove.dataset.color, remove.dataset.size]).toStrictEqual(["outlined", "error", "small"]);
    });
});

describe("Button loading", () => {
    it("marks the button as busy only while loading", () => {
        render(
            <>
                <Button>Save</Button>
                <Button loading>Saving</Button>
            </>,
        );

        const save = screen.getByRole("button", { name: "Save" });
        expect([save.hasAttribute("data-loading"), save.getAttribute("aria-busy")]).toStrictEqual([false, null]);
        const saving = screen.getByRole("button", { name: "Saving" });
        expect([saving.dataset.loading, saving.getAttribute("aria-busy")]).toStrictEqual(["", "true"]);
    });
});

describe("Button slots", () => {
    it("renders a slot as the element chosen in `slots`, merging the contract class with consumer props", () => {
        render(
            <Button slots={{ startIcon: "a" }} slotProps={{ startIcon: { href: "/downloads", className: "consumer-class" } }} startIcon={<span />}>
                Download
            </Button>,
        );

        const startIcon = screen.getByRole("link");
        expect(startIcon.getAttribute("href")).toBe("/downloads");
        expect(startIcon.className).toContain("consumer-class");
        expect(startIcon.className).toContain("startIcon");
    });
});

describe("Button with href", () => {
    it("renders a link with the button's contract, not a button", () => {
        render(
            <Button href="/pages" variant="outlined">
                Pages
            </Button>,
        );

        const pages = screen.getByRole("link", { name: "Pages" });
        expect(pages.tagName).toBe("A");
        expect(pages.getAttribute("href")).toBe("/pages");
        expect(pages.hasAttribute("role")).toBe(false);
        expect(pages.hasAttribute("type")).toBe(false);
        expect(pages.className).toContain("dextinityButton");
        expect(pages.dataset.variant).toBe("outlined");
        expect(screen.queryByRole("button")).toBeNull();
    });

    it("keeps a disabled link announced as a link, without a destination", () => {
        render(
            <Button href="/pages" disabled>
                Pages
            </Button>,
        );

        const pages = screen.getByRole("link", { name: "Pages" });
        expect([pages.hasAttribute("href"), pages.getAttribute("aria-disabled"), pages.dataset.disabled]).toStrictEqual([false, "true", ""]);
    });

    it("opens an external link in a new tab, with the external icon and a hint for assistive technology", () => {
        render(
            <>
                <Button href="https://example.com" external>
                    Site
                </Button>
                <Button href="https://example.com/admin" external labels={{ opensInNewTab: "(neuer Tab)" }}>
                    Admin
                </Button>
            </>,
        );

        const site = screen.getByRole("link", { name: "Site (opens in a new tab)" });
        expect([site.getAttribute("target"), site.getAttribute("rel"), site.dataset.external]).toStrictEqual(["_blank", "noopener noreferrer", ""]);
        expect(site.querySelector(".dextinityButton__endIcon")).not.toBeNull();
        expect(site.querySelector(".dextinityButton__externalHint")).not.toBeNull();
        expect(screen.getByRole("link", { name: "Admin (neuer Tab)" })).toBeDefined();
    });

    it("ignores `external` without href", () => {
        render(<Button external>Save</Button>);

        const save = screen.getByRole("button", { name: "Save" });
        expect([save.hasAttribute("data-external"), save.hasAttribute("target")]).toStrictEqual([false, false]);
    });
});

describe("Button render", () => {
    it("renders the element of `render` as the link", () => {
        render(
            <Button href="/pages" render={<a data-router-link="" />}>
                Pages
            </Button>,
        );

        const pages = screen.getByRole("link", { name: "Pages" });
        expect([pages.dataset.routerLink, pages.getAttribute("href"), pages.className.includes("dextinityButton")]).toStrictEqual([
            "",
            "/pages",
            true,
        ]);
    });

    it("renders the element of `render` as the button, passing the owner state to a render function", () => {
        render(
            <Button nativeButton={false} size="small" render={(props, state) => <span {...props} data-render-size={state.size} />}>
                Save
            </Button>,
        );

        const save = screen.getByRole("button", { name: "Save" });
        expect([save.tagName, save.dataset.renderSize, save.hasAttribute("type")]).toStrictEqual(["SPAN", "small", false]);
    });
});
