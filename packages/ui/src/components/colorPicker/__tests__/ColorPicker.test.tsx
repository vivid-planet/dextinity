import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Field } from "../../field/Field";
import { ColorPicker } from "../ColorPicker";

afterEach(cleanup);

describe("ColorPicker", () => {
    it("shows the color as #rrggbb and submits it", () => {
        const { container } = render(
            <Field label="Accent color">
                <ColorPicker name="accentColor" value="#ABC" onChange={vi.fn()} />
            </Field>,
        );

        expect(screen.getByRole("textbox", { name: "Accent color" })).toHaveProperty("value", "#aabbcc");
        expect(container.querySelector<HTMLInputElement>("input[type='hidden']")).toMatchObject({ name: "accentColor", value: "#aabbcc" });
    });

    it("doesn't submit the color while disabled", () => {
        const { container } = render(
            <Field label="Accent color" disabled>
                <ColorPicker name="accentColor" value="#aabbcc" onChange={vi.fn()} />
            </Field>,
        );

        expect(container.querySelector<HTMLInputElement>("input[type='hidden']")).toHaveProperty("disabled", true);
    });

    it.each(["disabled", "readOnly"] as const)("closes the picker when the field becomes %s", async (state) => {
        const onChange = vi.fn();
        const { rerender } = render(<ColorPicker name="accentColor" aria-label="Accent color" value="#aabbcc" onChange={onChange} />);
        fireEvent.click(screen.getByRole("button", { name: "Choose color" }));
        expect(await screen.findByRole("slider", { name: "Hue" })).toBeTruthy();

        rerender(<ColorPicker name="accentColor" aria-label="Accent color" value="#aabbcc" onChange={onChange} {...{ [state]: true }} />);

        await waitFor(() => expect(screen.queryByRole("slider", { name: "Hue" })).toBeNull());
        expect(onChange).not.toHaveBeenCalled();
    });
});
