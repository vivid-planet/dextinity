import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Split } from "../Split";

afterEach(cleanup);

describe("Split", () => {
    it("emits the contract classes and its configuration as data attributes", () => {
        const { container } = render(
            <Split aside="Aside" className="consumer-class">
                Main
            </Split>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinitySplit");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.asideposition).toBe("end");
        expect(root.dataset.asidewidth).toBe("default");
        expect(root.dataset.gap).toBe("block");
        expect(Array.from(root.children).map((child) => [child.className, child.textContent])).toStrictEqual([
            [expect.stringContaining("dextinitySplit__main"), "Main"],
            [expect.stringContaining("dextinitySplit__aside"), "Aside"],
        ]);
    });

    it("puts an aside at the start first in the reading order", () => {
        const { container } = render(
            <Split aside="Aside" asidePosition="start">
                Main
            </Split>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(Array.from(root.children).map((child) => child.textContent)).toStrictEqual(["Aside", "Main"]);
    });

    it("keeps what the user entered in a column when the aside changes sides", () => {
        const { rerender } = render(
            <Split aside={<input aria-label="Aside" />}>
                <input aria-label="Main" />
            </Split>,
        );
        fireEvent.change(screen.getByRole("textbox", { name: "Main" }), { target: { value: "Edited" } });

        rerender(
            <Split aside={<input aria-label="Aside" />} asidePosition="start">
                <input aria-label="Main" />
            </Split>,
        );

        expect(screen.getByRole("textbox", { name: "Main" })).toHaveProperty("value", "Edited");
        expect(screen.getByRole("textbox", { name: "Aside" })).toHaveProperty("value", "");
    });
});
