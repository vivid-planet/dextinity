import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";

import { clickTopmostAt } from "../../../storybook/clickTopmostAt";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import { TableRowButton } from "../TableRowButton";

const meta = {
    component: TableRowButton,
    title: "Building blocks/Tables & paging/TableRowButton",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { children: "Senior UX Designer", onClick: fn() },
    argTypes: {
        children: { control: "text" },
        className: { control: false },
    },
    render: function Render(args) {
        const [selected, setSelected] = useState(false);
        return (
            <TableRoot aria-label="Job ads" columnWidths={[{ width: 48 }, {}, { width: 140 }]} hideSkipLink>
                <TableBody>
                    <TableRow>
                        <TableCell>
                            <Checkbox aria-label="Select" checked={selected} onChange={setSelected} />
                        </TableCell>
                        <TableCell>
                            <TableRowButton {...args} />
                        </TableCell>
                        <TableCell>Vienna</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        );
    },
} satisfies Meta<typeof TableRowButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A click anywhere in the row presses the button, except on the checkbox.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ args, canvas, step }) => {
        const button = canvas.getByRole("button", { name: "Senior UX Designer" });
        const checkbox = canvas.getByRole("checkbox", { name: "Select" });

        await step("A click on another cell opens the item", async () => {
            await clickTopmostAt(canvas.getByRole("cell", { name: "Vienna" }));
            await expect(args.onClick).toHaveBeenCalledOnce();
        });

        await step("A click on the checkbox selects the row without opening the item", async () => {
            await clickTopmostAt(checkbox);
            await expect(checkbox).toBeChecked();
            await expect(args.onClick).toHaveBeenCalledOnce();
        });

        await step("The row shows the focus ring while the button has keyboard focus", async () => {
            await userEvent.tab();
            await expect(button).toHaveFocus();
            if (window.matchMedia("(forced-colors: active)").matches) {
                await expect(getComputedStyle(button, "::after").outlineStyle).toBe("solid");
            }
        });
    },
};
