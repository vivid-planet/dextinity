import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RangeSlider } from "../RangeSlider";

afterEach(cleanup);

describe("RangeSlider", () => {
    it("emits the slider's and its own root class", () => {
        const { container } = render(<RangeSlider aria-label="Price" value={{ start: 10, end: 20 }} onChange={vi.fn()} />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinitySlider");
        expect(root.className).toContain("dextinityRangeSlider");
    });

    it("names each thumb after the slider and its end", () => {
        render(<RangeSlider aria-label="Price" value={{ start: 10, end: 20 }} onChange={vi.fn()} labels={{ start: "Min", end: "Max" }} />);

        expect(screen.getByRole("slider", { name: "Price Min" }).getAttribute("aria-valuenow")).toBe("10");
        expect(screen.getByRole("slider", { name: "Price Max" }).getAttribute("aria-valuenow")).toBe("20");
    });
});
