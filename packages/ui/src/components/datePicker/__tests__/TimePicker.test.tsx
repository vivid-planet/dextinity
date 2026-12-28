import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Field } from "../../field/Field";
import { TimePicker } from "../TimePicker";

afterEach(cleanup);

describe("TimePicker", () => {
    it("shows the time in the locale and submits it as HH:mm", () => {
        const { container } = render(
            <Field label="Opens at">
                <TimePicker name="opensAt" value="14:05" onChange={vi.fn()} locale="en-US" />
            </Field>,
        );

        expect(screen.getByRole("textbox", { name: "Opens at" })).toHaveProperty("value", "02:05 PM");
        expect(container.querySelector<HTMLInputElement>("input[type='hidden']")).toMatchObject({ name: "opensAt", value: "14:05" });
    });

    it("shows and submits nothing for a value that is no HH:mm time", () => {
        const { container } = render(
            <Field label="Opens at">
                <TimePicker name="opensAt" value="08:30:00" onChange={vi.fn()} />
            </Field>,
        );

        expect(screen.getByRole("textbox", { name: "Opens at" })).toHaveProperty("value", "");
        expect(container.querySelector<HTMLInputElement>("input[type='hidden']")).toHaveProperty("value", "");
    });

    it("follows the surrounding field", () => {
        render(
            <Field label="Opens at" required readOnly state="error" validationMessage="Enter the time.">
                <TimePicker name="opensAt" value={null} onChange={vi.fn()} />
            </Field>,
        );

        const input = screen.getByRole("textbox", { name: "Opens at" });
        expect(input).toHaveAccessibleDescription("Enter the time.");
        expect(input).toBeRequired();
        expect(input).toHaveAttribute("readonly");
        expect(screen.getByRole("button", { name: "Choose time" })).toBeDisabled();
    });

    it("reads typed text on blur as HH:mm", async () => {
        const onChange = vi.fn();
        render(
            <Field label="Opens at">
                <TimePicker name="opensAt" value={null} onChange={onChange} />
            </Field>,
        );

        const input = screen.getByRole("textbox", { name: "Opens at" });
        fireEvent.change(input, { target: { value: "9:15 pm" } });
        await act(async () => fireEvent.blur(input));

        expect(onChange).toHaveBeenCalledWith("21:15");
    });
});
