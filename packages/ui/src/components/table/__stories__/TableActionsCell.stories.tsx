import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Icon } from "../../icon/Icon";
import { MenuItem } from "../../menu/MenuItem";
import { MenuSeparator } from "../../menu/MenuSeparator";
import { Panel } from "../../panel/Panel";
import { TableActionsCell, type TableActionsCellProps } from "../TableActionsCell";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

function StatefulTableActionsCell(props: TableActionsCellProps) {
    const [open, setOpen] = useState(props.open);
    return (
        <TableActionsCell
            {...props}
            open={open}
            onOpenChange={(nextOpen) => {
                props.onOpenChange(nextOpen);
                setOpen(nextOpen);
            }}
        />
    );
}

const meta = {
    component: TableActionsCell,
    title: "Building blocks/Tables & paging/TableActionsCell",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        label: "Actions for Senior UX Designer",
        open: false,
        onOpenChange: fn(),
        children: (
            <>
                <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={fn()} />
                <MenuSeparator />
                <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={fn()} />
            </>
        ),
    },
    argTypes: {
        label: { control: "text" },
        open: { control: false },
        onOpenChange: { control: false },
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args) => {
        const jobAds = [
            { id: "1", title: "Senior UX Designer", location: "Vienna" },
            { id: "2", title: "Frontend Developer", location: "Graz" },
            { id: "3", title: "Product Owner CMS", location: "Linz" },
        ];
        return (
            <Panel>
                <TableRoot
                    aria-label="Job ads"
                    columnWidths={[{ minWidth: 200 }, { width: 140 }, { width: "var(--dextinity-table-root-actions-column-width)" }]}
                >
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell aria-label="Actions">{null}</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {jobAds.map((jobAd, index) => (
                            <TableRow key={jobAd.id}>
                                <TableCell>{jobAd.title}</TableCell>
                                <TableCell>{jobAd.location}</TableCell>
                                <StatefulTableActionsCell {...args} label={index === 0 ? args.label : `Actions for ${jobAd.title}`} />
                            </TableRow>
                        ))}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
} satisfies Meta<typeof TableActionsCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ canvas, step }) => {
        const button = canvas.getByRole("button", { name: "Actions for Senior UX Designer" });
        const forcedColors = window.matchMedia("(forced-colors: active)").matches;

        await step("Without hover or focus, the button is hidden, except with forced colors", async () => {
            await expect(getComputedStyle(button).opacity).toBe(forcedColors ? "1" : "0");
        });

        await step("Tab reaches the hidden button, which shows while it has focus", async () => {
            await userEvent.tab();
            await userEvent.tab();
            await expect(button).toHaveFocus();
            await expect(getComputedStyle(button).opacity).toBe("1");
        });

        await step("Enter opens the menu, and the button stays visible while the menu is open", async () => {
            await userEvent.keyboard("{Enter}");
            const editItem = await screen.findByRole("menuitem", { name: "Edit" });
            // The menu is transparent in the first frame after it opens
            await waitFor(() => expect(editItem).toBeVisible());
            await expect(getComputedStyle(button).opacity).toBe("1");
        });
    },
};
