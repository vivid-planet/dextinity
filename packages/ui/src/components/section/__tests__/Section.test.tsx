import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Section } from "../Section";

afterEach(cleanup);

describe("Section", () => {
    it("is a region named by its title, with the contract classes", () => {
        const { container } = render(
            <Section title="Address" description="Where we send the contract." gap="fields" className="consumer-class">
                <span>Content</span>
            </Section>,
        );

        const root = container.firstElementChild as HTMLElement;
        expect(screen.getByRole("region", { name: "Address" })).toBe(root);
        expect(root.className).toContain("dextinitySection");
        expect(root.className).toContain("consumer-class");
        expect(root.dataset.gap).toBe("fields");
        expect(screen.getByRole("heading", { level: 2, name: "Address" }).className).toContain("dextinitySection__title");
        expect(screen.getByText("Where we send the contract.").className).toContain("dextinitySection__description");
        expect(screen.getByText("Content").parentElement?.className).toContain("dextinitySection__body");
    });

    it("renders the title as the given heading level", () => {
        render(<Section title="Address" slots={{ title: "h3" }} />);

        expect(screen.getByRole("heading", { level: 3, name: "Address" })).toBeInTheDocument();
    });
});
