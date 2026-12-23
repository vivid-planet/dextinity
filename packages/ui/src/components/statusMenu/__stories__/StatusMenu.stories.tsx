import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import type { StatusIndicatorStatus } from "../../statusIndicator/StatusIndicator";
import { TableBody } from "../../table/TableBody";
import { TableCell } from "../../table/TableCell";
import { TableHeader } from "../../table/TableHeader";
import { TableHeaderCell } from "../../table/TableHeaderCell";
import { TableRoot } from "../../table/TableRoot";
import { TableRow } from "../../table/TableRow";
import { StatusMenu, type StatusMenuOption } from "../StatusMenu";

const contentStatuses: StatusMenuOption[] = [{ value: "published" }, { value: "unpublished" }, { value: "archived" }];

const meta = {
    component: StatusMenu,
    title: "Building blocks/Status, tags & badges/StatusMenu",
    decorators: [themeDecorator],
    args: {
        value: "published",
        options: contentStatuses,
        open: false,
        onChange: fn(),
        onOpenChange: fn(),
    },
    argTypes: {
        value: { control: "select", options: contentStatuses.map((option) => option.value) },
        options: { control: false },
        placement: { control: "select", options: ["bottom-start", "bottom-end", "top-start", "top-end"] },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args, context) => {
        const [value, setValue] = useControlledArg(args, "value", context);
        const [open, setOpen] = useControlledArg(args, "open", context);
        return (
            <StatusMenu
                {...args}
                value={value}
                onChange={(nextValue) => {
                    args.onChange(nextValue);
                    setValue(nextValue);
                }}
                open={open}
                onOpenChange={(nextOpen) => {
                    args.onOpenChange(nextOpen);
                    setOpen(nextOpen);
                }}
            />
        );
    },
} satisfies Meta<typeof StatusMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The button shows the status like `StatusIndicator`, with a chevron on hover and focus; the menu picks another one.
 *
 * **Rules**
 *
 * - Use it where people change a status often, e.g. publish a page right in the page tree. Elsewhere, show a `StatusIndicator` and
 *   change the status in the detail or the edit view.
 * - Offer only the statuses people may pick, and disable the ones that don't apply, e.g. "Archived" for the home page.
 * - Report the change in a toast with Undo, as for every change that runs at once.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Status: Published" }));
        const menu = await screen.findByRole("menu");
        await userEvent.click(within(menu).getByRole("menuitemradio", { name: "Unpublished" }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith("unpublished"));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Status: Unpublished" })).toBeVisible());
    },
};

/**
 * A status that doesn't apply stays in the menu, disabled, so people see that it exists.
 */
export const DisabledOption: Story = {
    args: {
        options: [{ value: "published" }, { value: "unpublished" }, { value: "archived", disabled: true }],
        open: true,
    },
};

/**
 * Custom texts, e.g. translated or another wording, replace the system words in the button and the menu.
 */
export const CustomLabels: Story = {
    args: {
        value: "published",
        options: [
            { value: "published", label: "Aktiv" },
            { value: "unpublished", label: "Inaktiv" },
        ],
        labels: { menu: "Status", trigger: (status) => `Status: ${status}` },
    },
};

/**
 * For people who may only view, the status shows without the chevron and doesn't open a menu.
 */
export const Disabled: Story = {
    args: {
        disabled: true,
    },
};

interface Redirect {
    id: string;
    source: string;
    status: StatusIndicatorStatus;
}

const initialRedirects: Redirect[] = [
    { id: "1", source: "/jobs", status: "published" },
    { id: "2", source: "/team-old", status: "unpublished" },
    { id: "3", source: "/2019/summer-party", status: "published" },
];

const redirectStatuses: StatusMenuOption[] = [
    { value: "published", label: "Active" },
    { value: "unpublished", label: "Inactive" },
];

function RedirectStatus({ redirect, onChange }: { redirect: Redirect; onChange: (status: StatusIndicatorStatus) => void }) {
    const [open, setOpen] = useState(false);
    return (
        <StatusMenu
            value={redirect.status}
            onChange={onChange}
            options={redirectStatuses}
            open={open}
            onOpenChange={setOpen}
            aria-label={`Status of ${redirect.source}: ${redirect.status === "published" ? "Active" : "Inactive"}`}
        />
    );
}

function RedirectTable() {
    const [redirects, setRedirects] = useState(initialRedirects);
    return (
        <TableRoot aria-label="Redirects" hideSkipLink columnWidths={[{ minWidth: 200 }, { width: 160 }]}>
            <TableHeader>
                <TableHeaderCell>Source</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
            </TableHeader>
            <TableBody>
                {redirects.map((redirect) => (
                    <TableRow key={redirect.id}>
                        <TableCell>{redirect.source}</TableCell>
                        <TableCell>
                            <RedirectStatus
                                redirect={redirect}
                                onChange={(status) => setRedirects(redirects.map((item) => (item.id === redirect.id ? { ...item, status } : item)))}
                            />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </TableRoot>
    );
}

/**
 * In a table, each row has its own menu. Name the row in the button's `aria-label`, so the buttons of a column differ.
 */
export const InTable: Story = {
    parameters: { controls: { disable: true } },
    render: () => <RedirectTable />,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Status of /team-old: Inactive" }));
        await userEvent.click(within(await screen.findByRole("menu")).getByRole("menuitemradio", { name: "Active" }));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Status of /team-old: Active" })).toBeVisible());
    },
};
