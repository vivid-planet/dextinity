import type { Meta, StoryObj } from "@storybook/react-vite";
import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { Input } from "../../input/Input";
import { NumberInput } from "../../numberInput/NumberInput";
import { Panel } from "../../panel/Panel";
import { Select } from "../../select/Select";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableInlineEdit, type TableInlineEditProps } from "../TableInlineEdit";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

function StatefulTableInlineEdit(props: TableInlineEditProps<string>) {
    const [value, setValue] = useState(props.value);
    const [draft, setDraft] = useState(props.value);
    const [editing, setEditing] = useState(false);
    return (
        <TableInlineEdit
            {...props}
            value={value}
            draft={draft}
            onDraftChange={(nextDraft) => {
                props.onDraftChange(nextDraft);
                setDraft(nextDraft);
            }}
            editing={editing}
            onEditingChange={(nextEditing) => {
                props.onEditingChange(nextEditing);
                setEditing(nextEditing);
            }}
            onSave={async (nextValue) => {
                await props.onSave(nextValue);
                setValue(nextValue);
            }}
        >
            {value}
        </TableInlineEdit>
    );
}

const meta = {
    component: TableInlineEdit,
    title: "Building blocks/Tables & paging/TableInlineEdit",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        value: "Senior UX Designer",
        draft: "Senior UX Designer",
        onDraftChange: fn(),
        editing: false,
        onEditingChange: fn(),
        label: "Title of Senior UX Designer",
        renderEditor: ({ onChange, ...props }) => <Input {...props} value={String(props.value)} onChange={(event) => onChange(event.target.value)} />,
        onSave: fn(),
    },
    argTypes: {
        value: { control: false },
        draft: { control: false },
        onDraftChange: { control: false },
        editing: { control: false },
        onEditingChange: { control: false },
        children: { control: false },
        label: { control: "text" },
        renderEditor: { control: false },
        onSave: { control: false },
        disabled: { control: "boolean" },
        labels: { control: false },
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
                <TableRoot aria-label="Job ads" columnWidths={[{ minWidth: 240 }, { width: 140 }]}>
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {jobAds.map((jobAd, index) => (
                            <TableRow key={jobAd.id}>
                                <TableCell>
                                    <StatefulTableInlineEdit
                                        {...(args as TableInlineEditProps<string>)}
                                        value={index === 0 ? String(args.value) : jobAd.title}
                                        label={index === 0 ? args.label : `Title of ${jobAd.title}`}
                                    />
                                </TableCell>
                                <TableCell>{jobAd.location}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
} satisfies Meta<typeof TableInlineEdit>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ args, canvas, step }) => {
        const trigger = canvas.getByRole("button", { name: "Senior UX Designer", description: "Title of Senior UX Designer" });

        await step("Tab reaches the value after the table's skip link, and Enter shows the editor with the value selected", async () => {
            await userEvent.tab();
            await userEvent.tab();
            await expect(trigger).toHaveFocus();
            await userEvent.keyboard("{Enter}");
            await expect(args.onDraftChange).toHaveBeenLastCalledWith("Senior UX Designer");
            await expect(args.onEditingChange).toHaveBeenLastCalledWith(true);
            const input = canvas.getByRole("textbox", { name: "Title of Senior UX Designer" });
            await expect(input).toHaveFocus();
            await expect(input).toHaveValue("Senior UX Designer");
        });

        await step("Enter saves the typed value, and the focus returns to the value", async () => {
            await userEvent.keyboard("Lead UX Designer{Enter}");
            await expect(args.onSave).toHaveBeenCalledWith("Lead UX Designer");
            const savedTrigger = await canvas.findByRole("button", { name: "Lead UX Designer" });
            await waitFor(() => expect(savedTrigger).toHaveFocus());
            await expect(args.onEditingChange).toHaveBeenLastCalledWith(false);
        });

        await step("F2 shows the editor too, and Enter without a change doesn't save", async () => {
            await userEvent.keyboard("{F2}");
            await expect(canvas.getByRole("textbox", { name: "Title of Senior UX Designer" })).toHaveFocus();
            await userEvent.keyboard("{Enter}");
            await expect(args.onSave).toHaveBeenCalledTimes(1);
            await waitFor(() => expect(canvas.getByRole("button", { name: "Lead UX Designer" })).toHaveFocus());
        });

        await step("Leaving the editor saves the value", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "Lead UX Designer" }));
            await userEvent.keyboard("Principal UX Designer");
            await userEvent.tab();
            await expect(args.onSave).toHaveBeenLastCalledWith("Principal UX Designer");
            await expect(await canvas.findByRole("button", { name: "Principal UX Designer" })).toBeVisible();
        });
    },
};

/**
 * Escape discards the change and returns the focus to the value.
 */
export const CancelWithEscape: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Senior UX Designer" }));
        await userEvent.keyboard("Something else{Escape}");
        const trigger = canvas.getByRole("button", { name: "Senior UX Designer" });
        await expect(trigger).toHaveFocus();
        await expect(args.onSave).not.toHaveBeenCalled();
    },
};

/**
 * While the promise of `onSave` is pending, the editor shows a spinner and is read-only. When it rejects, the editor stays open with an
 * error.
 */
export const FailedSave: Story = {
    args: {
        onSave: fn(() => new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error("Network error")), 300))),
    },
    play: async ({ args, canvas, canvasElement, step }) => {
        await step("Saving shows that the save is pending", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "Senior UX Designer" }));
            await userEvent.keyboard("Lead UX Designer{Enter}");
            await expect(args.onSave).toHaveBeenCalledWith("Lead UX Designer");
            await expect(canvas.getByRole("textbox", { name: "Title of Senior UX Designer" })).toHaveAttribute("readonly");
            await expect(canvasElement.querySelector(".dextinityTableInlineEdit[data-pending]")).not.toBeNull();
        });

        await step("A failed save keeps the editor open with an error", async () => {
            const input = canvas.getByRole("textbox", { name: "Title of Senior UX Designer" });
            await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
            await expect(input).not.toHaveAttribute("readonly");
            await expect(input).toHaveValue("Lead UX Designer");
            await expect(input).toHaveFocus();
            await expect(canvas.getByText(/couldn't be saved/, { selector: "[role=status]" })).toBeVisible();
        });

        await step("Escape discards the change", async () => {
            await userEvent.keyboard("{Escape}");
            await expect(canvas.getByRole("button", { name: "Senior UX Designer" })).toHaveFocus();
            await expect(canvas.queryByText(/couldn't be saved/)).toBeNull();
        });
    },
};

/**
 * While a save is pending, Escape doesn't close the editor, and moving on to another cell keeps the focus there when the save finishes.
 */
export const PendingSave: Story = {
    args: {
        onSave: fn(() => new Promise<void>((resolve) => setTimeout(resolve, 500))),
    },
    play: async ({ args, canvas, step }) => {
        await step("Enter doesn't save while an input method is composing text", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "Senior UX Designer" }));
            await userEvent.keyboard("Lead UX Designer");
            const input = canvas.getByRole("textbox", { name: "Title of Senior UX Designer" });
            input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true }));
            await expect(args.onSave).not.toHaveBeenCalled();
            await expect(input).toHaveFocus();
        });

        await step("Escape doesn't close the editor while the save is pending", async () => {
            await userEvent.keyboard("{Enter}");
            await expect(args.onSave).toHaveBeenCalledWith("Lead UX Designer");
            await userEvent.keyboard("{Escape}");
            await expect(canvas.getByRole("textbox", { name: "Title of Senior UX Designer" })).toHaveAttribute("readonly");
            await waitFor(() => expect(canvas.getByRole("button", { name: "Lead UX Designer" })).toHaveFocus());
        });

        await step("Moving on while the save is pending keeps the focus on the next cell", async () => {
            await userEvent.keyboard("{Enter}");
            await userEvent.keyboard("Principal UX Designer{Enter}");
            await userEvent.tab();
            const nextTrigger = canvas.getByRole("button", { name: "Frontend Developer" });
            await expect(nextTrigger).toHaveFocus();
            await expect(await canvas.findByRole("button", { name: "Principal UX Designer" })).toBeVisible();
            await expect(nextTrigger).toHaveFocus();
        });
    },
};

/**
 * A `Select` with `multiple` gets the focus when the editor opens, not the buttons of its chips before it.
 */
export const SeveralValues: Story = {
    parameters: { controls: { disable: true } },
    render: function Render() {
        const [locations, setLocations] = useState(["Vienna", "Graz"]);
        const [draft, setDraft] = useState(locations);
        const [editing, setEditing] = useState(false);
        const options = ["Vienna", "Graz", "Linz"].map((location) => ({ value: location, label: location }));
        return (
            <Panel>
                <TableRoot aria-label="Job ads" columnWidths={[{ minWidth: 320 }]}>
                    <TableHeader>
                        <TableHeaderCell>Locations</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell>
                                <TableInlineEdit
                                    value={locations}
                                    draft={draft}
                                    onDraftChange={setDraft}
                                    editing={editing}
                                    onEditingChange={setEditing}
                                    label="Locations of Senior UX Designer"
                                    renderEditor={(props) => <Select {...props} name="locations" options={options} multiple />}
                                    onSave={setLocations}
                                >
                                    {locations.join(", ")}
                                </TableInlineEdit>
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Vienna, Graz" }));
        await expect(canvas.getByRole("combobox", { name: /^Locations of Senior UX Designer/ })).toHaveFocus();
    },
};

export const Disabled: Story = {
    args: { disabled: true },
};

/**
 * In a column of `Table`, `cell` returns the `TableInlineEdit`, with the editor that fits the value: here a `NumberInput` and a `Select`.
 */
export const InTable: Story = {
    parameters: { controls: { disable: true } },
    render: function Render() {
        interface JobAd {
            id: string;
            title: string;
            location: string;
            applicants: number | null;
        }
        const [jobAds, setJobAds] = useState<JobAd[]>([
            { id: "1", title: "Senior UX Designer", location: "Vienna", applicants: 12 },
            { id: "2", title: "Frontend Developer", location: "Graz", applicants: 31 },
            { id: "3", title: "Product Owner CMS", location: "Linz", applicants: 4 },
        ]);
        const locationOptions = ["Vienna", "Graz", "Linz", "Salzburg"].map((location) => ({ value: location, label: location }));

        const columns = useMemo(() => {
            async function updateJobAd(id: string, update: Partial<JobAd>) {
                await new Promise((resolve) => setTimeout(resolve, 300));
                setJobAds((previous) => previous.map((jobAd) => (jobAd.id === id ? { ...jobAd, ...update } : jobAd)));
            }
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", {
                    header: "Location",
                    size: 180,
                    cell: function LocationCell({ row, getValue }) {
                        const [editing, setEditing] = useState(false);
                        const [draft, setDraft] = useState(getValue());
                        return (
                            <TableInlineEdit
                                value={getValue()}
                                draft={draft}
                                onDraftChange={setDraft}
                                editing={editing}
                                onEditingChange={setEditing}
                                label={`Location of ${row.original.title}`}
                                renderEditor={({ onChange, ...props }) => (
                                    <Select
                                        {...props}
                                        name="location"
                                        options={locationOptions}
                                        onChange={(location) => {
                                            if (location != null) {
                                                onChange(location);
                                            }
                                        }}
                                    />
                                )}
                                onSave={(location) => updateJobAd(row.original.id, { location })}
                            >
                                {getValue()}
                            </TableInlineEdit>
                        );
                    },
                }),
                columnHelper.accessor("applicants", {
                    header: "Applicants",
                    size: 160,
                    meta: { align: "end" },
                    cell: function ApplicantsCell({ row, getValue }) {
                        const [editing, setEditing] = useState(false);
                        const [draft, setDraft] = useState(getValue());
                        return (
                            <TableInlineEdit
                                value={getValue()}
                                draft={draft}
                                onDraftChange={setDraft}
                                editing={editing}
                                onEditingChange={setEditing}
                                label={`Applicants of ${row.original.title}`}
                                renderEditor={(props) => <NumberInput {...props} min={0} />}
                                onSave={(applicants) => updateJobAd(row.original.id, { applicants })}
                            >
                                {getValue()}
                            </TableInlineEdit>
                        );
                    },
                }),
            ]);
            // eslint-disable-next-line react-hooks/exhaustive-deps -- the options never change
        }, []);
        const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });

        return (
            <Panel>
                <Table table={table} aria-label="Job ads" />
            </Panel>
        );
    },
    play: async ({ canvas, step }) => {
        await step("A Select edits the location, and choosing an option leaves the editor open until Enter", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "Vienna", description: "Location of Senior UX Designer" }));
            const select = canvas.getByRole("combobox", { name: /^Location of Senior UX Designer/ });
            await expect(select).toHaveFocus();
            await userEvent.click(select);
            await userEvent.click(await screen.findByRole("option", { name: "Salzburg" }));
            await waitFor(() => expect(select).toHaveFocus());
            await expect(select).toHaveTextContent("Salzburg");
            await userEvent.keyboard("{Enter}");
            await waitFor(() => expect(canvas.getByRole("button", { name: "Salzburg" })).toHaveFocus());
        });

        await step("A NumberInput edits the number of applicants", async () => {
            await userEvent.click(canvas.getByRole("button", { name: "31" }));
            await userEvent.keyboard("40{Enter}");
            await waitFor(() => expect(canvas.getByRole("button", { name: "40" })).toHaveFocus());
        });
    },
};
