import { cleanup, render } from "@testing-library/react";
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
});
