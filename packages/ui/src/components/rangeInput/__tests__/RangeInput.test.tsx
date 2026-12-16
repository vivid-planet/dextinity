import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Field } from "../../field/Field";
import { RangeInput } from "../RangeInput";

afterEach(cleanup);

describe("RangeInput", () => {
    it("emits the root class, its parts, and the owner state", () => {
        const { container } = render(<RangeInput aria-label="Price" value={null} onChange={vi.fn()} slider disabled />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.className).toContain("dextinityRangeInput");
        expect([root.dataset.disabled, root.dataset.slider]).toStrictEqual(["", ""]);
        expect(root.querySelector(".dextinityRangeInput__inputs")).not.toBeNull();
        expect(root.querySelector(".dextinityRangeInput__slider")?.className).toContain("dextinityRangeSlider");
    });

    it("follows the surrounding field", () => {
        render(
            <Field label="Price" layout="group" state="error" validationMessage="Enter a smaller range." required>
                <RangeInput value={{ start: 1, end: 2 }} onChange={vi.fn()} />
            </Field>,
        );

        expect(screen.getByRole("group", { name: "Price" })).toBeTruthy();
        for (const name of ["Price From", "Price To"]) {
            const input = screen.getByRole("textbox", { name });
            expect(input.getAttribute("aria-invalid")).toBe("true");
            expect(input).toHaveAccessibleDescription("Enter a smaller range. Required");
        }
    });

    it("keeps the outer limits when the other end lies beyond them", async () => {
        const onChange = vi.fn();
        render(<RangeInput aria-label="Price" value={{ start: 20, end: 200 }} onChange={onChange} min={50} max={100} />);

        const startInput = screen.getByRole("textbox", { name: "Price From" });
        await userEvent.clear(startInput);
        await userEvent.type(startInput, "150");
        await userEvent.tab();
        await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ start: 100, end: 200 }));

        const endInput = screen.getByRole("textbox", { name: "Price To" });
        await userEvent.clear(endInput);
        await userEvent.type(endInput, "10");
        await userEvent.tab();
        await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ start: 20, end: 50 }));
    });
});
