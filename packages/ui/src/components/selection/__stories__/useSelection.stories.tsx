import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";

import { storyModKey } from "../../../storybook/keyboardPlatformDecorator";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { jobAds } from "../../../storybook/patterns/jobAds";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { StatusIndicator } from "../../statusIndicator/StatusIndicator";
import { TableBody } from "../../table/TableBody";
import { TableCell } from "../../table/TableCell";
import { TableHeader } from "../../table/TableHeader";
import { TableHeaderCell } from "../../table/TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../../table/TableRoot";
import { TableRow } from "../../table/TableRow";
import { useSelection } from "../useSelection";

const ids = jobAds.map((jobAd) => jobAd.id);

const columnWidths: TableColumnWidth[] = [{ width: 48 }, { minWidth: 120 }, { width: 136 }];

function SelectableTable() {
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const selection = useSelection({ ids, selectedIds, onSelectionChange: setSelectedIds });

    return (
        <TableRoot
            aria-label="Job ads"
            columnWidths={columnWidths}
            hideSkipLink
            toolbar={`${selectedIds.length} selected`}
            slotProps={{ root: { onKeyDown: selection.onKeyDown } }}
        >
            <TableHeader>
                <TableHeaderCell>
                    <Checkbox
                        checked={selection.allSelected}
                        indeterminate={selection.someSelected}
                        onChange={(checked) => (checked ? selection.selectAll() : selection.clear())}
                        aria-label="Select all job ads"
                    />
                </TableHeaderCell>
                <TableHeaderCell>Title</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
            </TableHeader>
            <TableBody>
                {jobAds.map((jobAd) => (
                    <TableRow key={jobAd.id} selected={selection.isSelected(jobAd.id)}>
                        <TableCell>
                            <Checkbox
                                checked={selection.isSelected(jobAd.id)}
                                onChange={() => selection.toggle(jobAd.id)}
                                aria-label={`Select ${jobAd.title}`}
                            />
                        </TableCell>
                        <TableCell>{jobAd.title}</TableCell>
                        <TableCell>
                            <StatusIndicator status={jobAd.status} />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </TableRoot>
    );
}

const meta = {
    title: "Patterns/Multi-select/useSelection",
    decorators: [noTopBarDecorator, themeDecorator],
    render: () => <SelectableTable />,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * `useSelection` keeps the selected ids of a list: a checkbox toggles one item, Shift-click selects the range from the
 * previously toggled item, ⌘A (Ctrl+A) selects all visible items and Escape clears the selection.
 *
 * **Rules**
 *
 * - The selection survives filtering; the count includes hidden items.
 * - Clicking the row opens the item, the checkbox selects it.
 */
export const Default: Story = {
    play: async ({ canvas }) => {
        const selectAll = canvas.getByRole("checkbox", { name: "Select all job ads" });
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select Frontend Developer" }));
        await userEvent.keyboard("{Shift>}");
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select QA Engineer" }));
        await userEvent.keyboard("{/Shift}");
        await expect(canvas.getByText("4 selected")).toBeInTheDocument();
        await expect(selectAll).toBePartiallyChecked();

        await userEvent.keyboard(`{${storyModKey()}>}a{/${storyModKey()}}`);
        await expect(canvas.getByText("7 selected")).toBeInTheDocument();
        await expect(selectAll).toBeChecked();

        await userEvent.keyboard("{Escape}");
        await expect(canvas.getByText("0 selected")).toBeInTheDocument();
        await expect(selectAll).not.toBeChecked();
    },
};
