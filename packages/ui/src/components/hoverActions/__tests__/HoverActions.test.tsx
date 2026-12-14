import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HoverActions } from "../HoverActions";

afterEach(cleanup);

describe("HoverActions", () => {
    it("renders the content and the actions with the contract classes and the placement", () => {
        const { container } = render(
            <HoverActions placement="top-end" className="consumer-class" actions={<button type="button">Edit</button>}>
                Careers
            </HoverActions>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityHoverActions");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.placement).toBe("top-end");
        expect(root.textContent).toContain("Careers");
        expect(screen.getByRole("button", { name: "Edit" }).parentElement?.className).toContain("dextinityHoverActions__actions");
    });

    it("renders the root as the element given in render", () => {
        const { container } = render(
            <ul>
                <HoverActions render={<li />} actions={<button type="button">Edit</button>}>
                    Careers
                </HoverActions>
            </ul>,
        );

        expect(container.querySelector("li.dextinityHoverActions")).not.toBeNull();
    });
});
