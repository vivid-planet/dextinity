import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Stack } from "../Stack";

afterEach(cleanup);

describe("Stack", () => {
    it("emits the contract class and its configuration as data attributes", () => {
        const { container } = render(<Stack className="consumer-class" />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.tagName).toBe("DIV");
        expect(root.className).toContain("dextinityStack");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.gap).toBe("group");
        expect(root.dataset.align).toBe("stretch");
    });

    it("renders the given element", () => {
        const { container } = render(<Stack gap="section" render={<section />} />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.tagName).toBe("SECTION");
        expect(root.className).toContain("dextinityStack");
        expect(root.dataset.gap).toBe("section");
    });
});
