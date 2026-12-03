import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Panel } from "../../panel/Panel";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import horizontalScrollStyles from "./horizontalScroll.module.scss";

const columnWidths: TableColumnWidth[] = [{ minWidth: 200 }, { width: 140 }, { width: 120 }];

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    decorators: [themeDecorator],
    args: { "aria-label": "Job ads", columnWidths, children: null },
    argTypes: {
        columnWidths: { control: false },
        children: { control: false },
        className: { control: false },
        style: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
        <Panel>
            <TableRoot {...args}>
                <TableHeader>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                        <TableCell>Vienna</TableCell>
                        <TableCell align="end">12</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Frontend Developer</TableCell>
                        <TableCell>Graz</TableCell>
                        <TableCell align="end">31</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Product Owner CMS</TableCell>
                        <TableCell>Linz</TableCell>
                        <TableCell align="end">4</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        </Panel>
    ),
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The table has no frame of its own and sits in a `Panel`.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ canvas }) => {
        if (window.matchMedia("(forced-colors: active)").matches) {
            await expect(getComputedStyle(canvas.getByRole("columnheader", { name: "Title" })).borderBottomStyle).toBe("solid");
        }
    },
};

/**
 * When every column has a width, the table is only as wide as its columns.
 */
export const FixedColumnWidths: Story = {
    args: { columnWidths: [{ width: 240 }, { width: 140 }, { width: 120 }] },
    play: async ({ canvas }) => {
        const widths = ["Title", "Location", "Applicants"].map((name) =>
            Math.round(canvas.getByRole("columnheader", { name }).getBoundingClientRect().width),
        );
        await expect(widths).toStrictEqual([240, 140, 120]);
    },
};

export const HorizontalScroll: Story = {
    tags: ["forced-colors"],
    render: (args) => (
        <div className={horizontalScrollStyles.narrow}>
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell>Senior UX Designer</TableCell>
                            <TableCell>Vienna</TableCell>
                            <TableCell align="end">12</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell>Frontend Developer</TableCell>
                            <TableCell>Graz</TableCell>
                            <TableCell align="end">31</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell>Product Owner CMS</TableCell>
                            <TableCell>Linz</TableCell>
                            <TableCell align="end">4</TableCell>
                        </TableRow>
                    </TableBody>
                </TableRoot>
            </Panel>
        </div>
    ),
    play: async ({ canvas, canvasElement, step }) => {
        const region = await canvas.findByRole("region", { name: "Job ads" });

        await step("The Title column is at least as wide as its minWidth", async () => {
            await expect(Math.round(canvas.getByRole("columnheader", { name: "Title" }).getBoundingClientRect().width)).toBeGreaterThanOrEqual(200);
        });

        await step("The table scrolls sideways", async () => {
            const scroller = canvasElement.querySelector(".dextinityTableRoot__scroller");
            scroller?.scrollTo({ left: scroller.scrollWidth });
            await expect(scroller?.scrollLeft).toBeGreaterThan(0);
        });

        await step("The scrolling area takes keyboard focus", async () => {
            await userEvent.tab();
            await expect(region).toHaveFocus();
            if (window.matchMedia("(forced-colors: active)").matches && region.parentElement != null) {
                await expect(getComputedStyle(region.parentElement, "::after").outlineStyle).toBe("solid");
            }
        });
    },
};
