import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Field } from "../../field/Field";
import { TimeRangePicker } from "../TimeRangePicker";

afterEach(cleanup);

describe("TimeRangePicker", () => {
    it("submits the ends as HH:mm under the field name", () => {
        const { container } = render(
            <Field label="Opening hours">
                <TimeRangePicker name="openingHours" value={{ start: "09:00", end: null }} onChange={vi.fn()} />
            </Field>,
        );

        const hiddenInputs = container.querySelectorAll<HTMLInputElement>("input[type='hidden']");
        expect([...hiddenInputs].map((input) => [input.name, input.value])).toEqual([
            ["openingHours.start", "09:00"],
            ["openingHours.end", ""],
        ]);
    });

    it("removes the range when both ends are emptied", async () => {
        const onChange = vi.fn();
        render(
            <Field label="Opening hours">
                <TimeRangePicker name="openingHours" value={{ start: "09:00", end: null }} onChange={onChange} />
            </Field>,
        );

        const start = screen.getByRole("textbox", { name: "Opening hours Start" });
        fireEvent.change(start, { target: { value: "" } });
        await act(async () => fireEvent.blur(start));

        expect(onChange).toHaveBeenCalledWith(null);
    });

    it("follows the surrounding field with both inputs", () => {
        render(
            <Field label="Opening hours" required disabled>
                <TimeRangePicker name="openingHours" value={null} onChange={vi.fn()} />
            </Field>,
        );

        for (const input of screen.getAllByRole("textbox")) {
            expect(input).toBeDisabled();
            expect(input).toHaveAttribute("aria-required", "true");
        }
        expect(screen.getByRole("button", { name: "Choose start time" })).toBeDisabled();
    });
});
