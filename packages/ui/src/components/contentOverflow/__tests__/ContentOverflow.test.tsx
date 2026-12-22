import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { render } from "../../../intl/__tests__/renderWithIntl";
import { ContentOverflow } from "../ContentOverflow";

afterEach(cleanup);

describe("ContentOverflow", () => {
    it("renders the contract classes", () => {
        const { container } = render(<ContentOverflow className="consumer-class">Senior UX Designer</ContentOverflow>);

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityContentOverflow");
        expect(root.className).toContain("consumer-class");
        expect(screen.getByText("Senior UX Designer").className).toContain("dextinityContentOverflow__content");
        expect(screen.getByText("Senior UX Designer").parentElement?.className).toContain("dextinityContentOverflow__viewport");
        expect(root.hasAttribute("data-overflowing")).toBe(false);
    });
});
