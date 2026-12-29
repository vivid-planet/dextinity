import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StatusMenu, type StatusMenuOption } from "../StatusMenu";

afterEach(cleanup);

function noop() {}

const options: StatusMenuOption[] = [{ value: "published" }, { value: "unpublished" }, { value: "archived", label: "Im Archiv" }];

describe("StatusMenu", () => {
    it("emits the root class and owner state on the button", () => {
        render(<StatusMenu value="unpublished" onChange={noop} options={options} open={false} onOpenChange={noop} disabled />);

        const button = screen.getByRole("button", { name: "Status: Unpublished" });
        expect(button.className).toContain("dextinityStatusMenu");
        expect([button.dataset.status, button.hasAttribute("data-disabled")]).toStrictEqual(["unpublished", true]);
        expect(button.querySelector(".dextinityStatusIndicator")?.textContent).toBe("Unpublished");
    });

    it("shows the label of the current option and names the button with labels.trigger", () => {
        render(
            <StatusMenu
                value="archived"
                onChange={noop}
                options={options}
                open={false}
                onOpenChange={noop}
                labels={{ trigger: (status) => `Status ändern: ${status}` }}
            />,
        );

        const button = screen.getByRole("button", { name: "Status ändern: Im Archiv" });
        expect(button.hasAttribute("data-disabled")).toBe(false);
        expect(button.textContent).toBe("Im Archiv");
    });
});
