import type { Meta, StoryObj } from "@storybook/react-vite";
import { type MouseEvent, useState } from "react";
import { expect, fn, userEvent } from "storybook/test";

import { clickTopmostAt } from "../../../storybook/clickTopmostAt";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { Select } from "../../select/Select";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import { TableRowLink } from "../TableRowLink";

const statusOptions = [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
];

const meta = {
    component: TableRowLink,
    title: "Building blocks/Tables & paging/TableRowLink",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        href: "/job-ads/1",
        children: "Senior UX Designer",
        // Stays on the page, like a client-side router that handles the click
        onClick: fn((event: MouseEvent<HTMLAnchorElement>) => event.preventDefault()),
    },
    argTypes: {
        children: { control: "text" },
        className: { control: false },
        render: { control: false },
    },
    render: function Render(args) {
        const [selected, setSelected] = useState(false);
        const [status, setStatus] = useState<string | null>("draft");
        return (
            <TableRoot aria-label="Job ads" columnWidths={[{ width: 48 }, {}, { width: 160 }, { width: 140 }]} hideSkipLink>
                <TableBody>
                    <TableRow>
                        <TableCell>
                            <Checkbox aria-label="Select" checked={selected} onChange={setSelected} />
                        </TableCell>
                        <TableCell>
                            <TableRowLink {...args} />
                        </TableCell>
                        <TableCell>
                            <Select aria-label="Status" name="status" options={statusOptions} value={status} onChange={setStatus} />
                        </TableCell>
                        <TableCell>Vienna</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        );
    },
} satisfies Meta<typeof TableRowLink>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A click anywhere in the row follows the link, except on the checkbox.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ args, canvas, step }) => {
        const link = canvas.getByRole("link", { name: "Senior UX Designer" });
        const checkbox = canvas.getByRole("checkbox", { name: "Select" });

        await step("A click on another cell follows the link", async () => {
            await clickTopmostAt(canvas.getByRole("cell", { name: "Vienna" }));
            await expect(args.onClick).toHaveBeenCalledOnce();
        });

        await step("A click on the checkbox selects the row without following the link", async () => {
            await clickTopmostAt(checkbox);
            await expect(checkbox).toBeChecked();
            await expect(args.onClick).toHaveBeenCalledOnce();
        });

        await step("The row shows the focus ring while the link has keyboard focus", async () => {
            await userEvent.tab();
            await expect(link).toHaveFocus();
            if (window.matchMedia("(forced-colors: active)").matches) {
                await expect(getComputedStyle(link, "::after").outlineStyle).toBe("solid");
            }
        });

        await step("A click on the edge of the select focuses it without following the link", async () => {
            const select = canvas.getByRole("combobox", { name: /Status/ });
            const fieldBox = select.closest(".dextinityField__box");
            if (fieldBox == null) {
                throw new Error("The select has no field box");
            }
            await clickTopmostAt(fieldBox, { x: 2, y: fieldBox.getBoundingClientRect().height / 2 });
            await expect(args.onClick).toHaveBeenCalledOnce();
            await expect(select).toHaveFocus();
        });
    },
};
