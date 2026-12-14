import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { updateStoryArgs, useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Card } from "../../card/Card";
import { Link } from "../../link/Link";
import { Panel } from "../../panel/Panel";
import { TableBody } from "../../table/TableBody";
import { TableCell } from "../../table/TableCell";
import { TableHeader } from "../../table/TableHeader";
import { TableHeaderCell } from "../../table/TableHeaderCell";
import { TableRoot } from "../../table/TableRoot";
import { TableRow } from "../../table/TableRow";
import { ContentOverflow } from "../ContentOverflow";
import styles from "./ContentOverflow.stories.module.scss";

const longText =
    "We are looking for a Senior UX Designer who shapes the editing experience of our content management system together with developers, product owners and editors. You research how editors work, sketch flows, and test prototypes with real users.";

const meta = {
    component: ContentOverflow,
    title: "Building blocks/Panels, cards & metrics/ContentOverflow",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        children: longText,
        labels: { open: "Show full description", dialogTitle: "Description" },
        onOpenChange: fn(),
    },
    argTypes: {
        children: { control: "text" },
        maxLines: { control: "number" },
        open: { control: "boolean" },
        onOpenChange: { control: false },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args, context) => {
        const [open, setOpen] = useControlledArg(args, "open", context);
        return (
            <div className={styles.narrow}>
                <ContentOverflow
                    {...args}
                    open={open}
                    onOpenChange={(nextOpen) => {
                        args.onOpenChange?.(nextOpen);
                        setOpen(nextOpen);
                    }}
                />
            </div>
        );
    },
} satisfies Meta<typeof ContentOverflow>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Content that doesn't fit is cut off with a fade. A click opens the full content in a dialog.
 *
 * **Rules**
 *
 * - Use it where the content's length is unknown and the place is small, e.g. a description in a table cell or a card.
 * - Name what is shown in `labels.open` and `labels.dialogTitle`, e.g. "Show full description" and "Description".
 * - Show content in full where there is room; don't use it for short values such as names.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ args, canvas, id }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Show full description" }));
        const dialog = await screen.findByRole("dialog", { name: "Description" });
        await expect(dialog).toHaveTextContent(longText);
        await expect(args.onOpenChange).toHaveBeenLastCalledWith(true);
        await userEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

        updateStoryArgs(id, { open: true });
        await screen.findByRole("dialog", { name: "Description" });
        await userEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
};

/**
 * In a narrow table cell, the row stays at its height. Tab focuses the cut-off content, Enter opens the dialog, and Escape
 * closes it and returns the focus.
 */
export const InTableCell: Story = {
    parameters: { controls: { disable: true } },
    render: (args) => (
        <Panel>
            <TableRoot aria-label="Job ads" columnWidths={[{ width: 200 }, { width: 240 }, { width: 120 }]}>
                <TableHeader>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Description</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                        <TableCell>
                            <ContentOverflow labels={args.labels} maxLines={2} onOpenChange={args.onOpenChange}>
                                {longText}
                            </ContentOverflow>
                        </TableCell>
                        <TableCell>Vienna</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Frontend Developer</TableCell>
                        <TableCell>
                            <ContentOverflow labels={args.labels} maxLines={2}>
                                Builds the admin with React.
                            </ContentOverflow>
                        </TableCell>
                        <TableCell>Graz</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        </Panel>
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getAllByRole("button", { name: "Show full description" })).toHaveLength(1);
        const button = canvas.getByRole("button", { name: "Show full description" });
        button.focus();
        await expect(button).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        const dialog = await screen.findByRole("dialog", { name: "Description" });
        await expect(dialog).toHaveTextContent(longText);
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        await waitFor(() => expect(button).toHaveFocus());
    },
};

/**
 * Rich content in a card: the links in the cut-off content don't react, the dialog shows them in full.
 */
export const InCard: Story = {
    parameters: { controls: { disable: true } },
    render: (args) => (
        <Card title="About the team" className={styles.card}>
            <ContentOverflow
                labels={{ open: "Show full text", dialogTitle: "About the team" }}
                maxLines={4}
                onOpenChange={args.onOpenChange}
                className={styles.cardText}
            >
                <p>Our product team of twelve builds the content management system that editors of more than fifty websites work with every day.</p>
                <p>
                    We work in two-week sprints, review each other’s work, and ship small changes often. Read more on our{" "}
                    <Link href="#careers">careers page</Link>.
                </p>
                <ul>
                    <li>Flexible hours and remote work</li>
                    <li>Learning budget of 2,000 € a year</li>
                </ul>
            </ContentOverflow>
        </Card>
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getByText("careers page").closest("[inert]")).not.toBeNull();
        await userEvent.click(canvas.getByRole("button", { name: "Show full text" }));
        const dialog = await screen.findByRole("dialog", { name: "About the team" });
        await waitFor(() => expect(within(dialog).getByRole("link", { name: "careers page" })).toBeVisible());
        await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
};

/**
 * Content that fits shows as it is, without a button.
 */
export const FittingContent: Story = {
    args: { children: "Builds the admin with React." },
    play: async ({ canvas }) => {
        await expect(canvas.getByText("Builds the admin with React.")).toBeVisible();
        await expect(canvas.queryByRole("button")).toBeNull();
        await userEvent.tab();
        await expect(document.body).toHaveFocus();
    },
};

/**
 * `maxLines` sets how many lines show before the content is cut off.
 */
export const MaxLines: Story = {
    args: { maxLines: 1 },
};
