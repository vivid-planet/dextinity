import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Inline } from "../Inline";

afterEach(cleanup);

describe("Inline", () => {
    it("emits the contract class and its configuration as data attributes", () => {
        const { container } = render(<Inline className="consumer-class" justify="spaceBetween" />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityInline");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.gap).toBe("items");
        expect(root.dataset.align).toBe("center");
        expect(root.dataset.justify).toBe("spaceBetween");
        expect(root).not.toHaveAttribute("data-singleline");
    });

    it("marks a single line", () => {
        const { container } = render(<Inline singleLine render={<ul />} />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.tagName).toBe("UL");
        expect(root).toHaveAttribute("data-singleline");
    });
});
