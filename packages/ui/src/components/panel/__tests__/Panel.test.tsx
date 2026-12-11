import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Panel } from "../Panel";

afterEach(cleanup);

describe("Panel", () => {
    it("renders the contract classes and owner state, named by its title", () => {
        render(
            <Panel title="Recently edited" description="Last 30 days" actions={<button type="button">More</button>} className="consumer-class">
                Content
            </Panel>,
        );

        const root = screen.getByRole("region", { name: "Recently edited" });
        expect(root.className).toContain("dextinityPanel");
        expect(root.className).toContain("consumer-class");
        expect([root.dataset.variant, root.dataset.padding]).toStrictEqual(["glass", "default"]);
        expect(screen.getByRole("heading", { level: 2 }).className).toContain("dextinityPanel__title");
        expect(screen.getByText("Last 30 days").className).toContain("dextinityPanel__description");
        expect(screen.getByRole("button").parentElement?.className).toContain("dextinityPanel__actions");
        expect(screen.getByText("Content").className).toContain("dextinityPanel__body");
    });

    it("renders no header without title, description, or actions", () => {
        const { container } = render(
            <Panel variant="solid" padding="none">
                Rows
            </Panel>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect([root.dataset.variant, root.dataset.padding]).toStrictEqual(["solid", "none"]);
        expect(root.querySelector(".dextinityPanel__header")).toBeNull();
    });

    it("renders the collapsible contract classes and owner state", () => {
        const { container } = render(
            <Panel title="Address" collapsible expanded={false}>
                Content
            </Panel>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(root.dataset.collapsible).toBe("");
        expect(root.dataset.expanded).toBeUndefined();
        expect(screen.getByRole("button", { name: "Address" }).className).toContain("dextinityPanel__trigger");
        expect(root.querySelector(".dextinityPanel__expandIcon")).not.toBeNull();
        expect(root.querySelector(".dextinityPanel__collapse > .dextinityPanel__body")).not.toBeNull();
    });

    it("is expanded and has no trigger when it isn't collapsible", () => {
        const { container } = render(<Panel title="Address">Content</Panel>);

        const root = container.firstElementChild as HTMLElement;
        expect(root.dataset.expanded).toBe("");
        expect(root.dataset.collapsible).toBeUndefined();
        expect(screen.queryByRole("button")).toBeNull();
    });
});
