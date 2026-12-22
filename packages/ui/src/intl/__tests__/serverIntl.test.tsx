import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// React's `cache` only memoizes within a Server Component render, so memoize it to emulate a single request
vi.mock("react", async (importOriginal) => {
    const actual = await importOriginal<typeof import("react")>();
    return {
        ...actual,
        cache: <T,>(fn: () => T) => {
            let value: T | undefined;
            return () => (value ??= fn());
        },
    };
});

// What the `react-server` condition of `#intl` does in Server Components
vi.mock("#intl", () => import("../serverIntl"));

describe("components in Server Components", () => {
    it("throw without setUiServerIntl", async () => {
        const { StatTile } = await import("../../components/statTile/StatTile");

        expect(() => renderToStaticMarkup(<StatTile label="Orders" value={1} />)).toThrow(/setUiServerIntl/);
    });

    it("take their texts from setUiServerIntl, and their own labels win", async () => {
        const { setUiServerIntl } = await import("../serverIntl");
        const { StatTile } = await import("../../components/statTile/StatTile");
        setUiServerIntl("de", { "dextinity.ui.statTile.trendUp": "Steigend" });

        expect(renderToStaticMarkup(<StatTile label="Orders" value={1} trend="up" />)).toContain('aria-label="Steigend"');
        expect(renderToStaticMarkup(<StatTile label="Orders" value={1} trend="up" labels={{ trendUp: "Mehr" }} />)).toContain('aria-label="Mehr"');
    });
});
