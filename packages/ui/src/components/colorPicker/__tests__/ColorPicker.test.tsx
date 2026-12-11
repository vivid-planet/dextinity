import { cleanup, render, screen } from "@testing-library/react";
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
});
