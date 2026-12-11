import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Grid } from "../Grid";

afterEach(cleanup);

describe("Grid", () => {
    it("emits the contract class and its configuration as data attributes", () => {
        const { container } = render(<Grid className="consumer-class" />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityGrid");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.gap).toBe("block");
        expect(root.dataset.minitemwidth).toBe("default");
        expect(root).not.toHaveAttribute("data-maxcolumns");
    });

    it("emits the maximum number of columns", () => {
        const { container } = render(<Grid maxColumns={3} minItemWidth="small" />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.dataset.maxcolumns).toBe("3");
        expect(root.dataset.minitemwidth).toBe("small");
    });
});
