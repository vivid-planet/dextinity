import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { Icon } from "../../../components/icon/Icon";
import { formatKeyboardShortcut, formatKeyboardShortcutText } from "../../../components/keyboardShortcut/formatKeyboardShortcut";
import { useKeyboardShortcutPlatform } from "../../../components/keyboardShortcut/keyboardShortcutPlatform";
import { useSelection } from "../../../components/selection/useSelection";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { TableBody } from "../../../components/table/TableBody";
import { TableCell } from "../../../components/table/TableCell";
import { TableHeader } from "../../../components/table/TableHeader";
import { TableHeaderCell } from "../../../components/table/TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../../../components/table/TableRoot";
import { TableRow } from "../../../components/table/TableRow";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { appShellDecorator } from "../../../storybook/appShellDecorator";
import { storyModKey } from "../../../storybook/keyboardPlatformDecorator";
import { type JobAd, jobAds as initialJobAds } from "../../../storybook/patterns/jobAds";
import {
    PatternExample,
    PatternKeyboardShortcuts,
    PatternLinks,
    PatternPage,
    PatternRules,
    PatternSection,
    PatternSteps,
    PatternUses,
} from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";

const columnWidths: TableColumnWidth[] = [{ width: 48 }, { minWidth: 120 }, { width: 136 }];

function MultiSelectExample() {
    const [jobAds, setJobAds] = useState<JobAd[]>(initialJobAds.slice(0, 5));
    const [selectedIds, setSelectedIds] = useState<string[]>(["2"]);
    const { toasts, add, dismiss } = useToasts();
    const selection = useSelection({ ids: jobAds.map((jobAd) => jobAd.id), selectedIds, onSelectionChange: setSelectedIds });

    const applyStatus = (status: JobAd["status"], verb: string) => {
        const previous = jobAds;
        const skipped = status === "published" ? jobAds.filter((jobAd) => selection.isSelected(jobAd.id) && jobAd.status === "archived") : [];
        const changed = jobAds.filter((jobAd) => selection.isSelected(jobAd.id) && !skipped.includes(jobAd));
        setJobAds(jobAds.map((jobAd) => (changed.includes(jobAd) ? { ...jobAd, status } : jobAd)));
        selection.clear();
        const skippedText = skipped.length > 0 ? ` · ${skipped.length} archived skipped` : "";
        add({
            message: `${changed.length} ${verb}${skippedText}`,
            action: { label: "Undo", onClick: () => setJobAds(previous) },
        });
    };

    return (
        <PatternExample>
            <TableRoot aria-label="Job ads" columnWidths={columnWidths} hideSkipLink slotProps={{ root: { onKeyDown: selection.onKeyDown } }}>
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
            <BulkActionBar
                count={selectedIds.length}
                onClear={selection.clear}
                actions={[
                    { label: "Publish", icon: <Icon name="check" />, onClick: () => applyStatus("published", "published") },
                    { label: "Archive", icon: <Icon name="archive" />, onClick: () => applyStatus("archived", "archived") },
                ]}
            />
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PatternExample>
    );
}

function MultiSelectPage() {
    const apple = useKeyboardShortcutPlatform() === "apple";
    const selectAllKeys = formatKeyboardShortcutText("mod+a", apple);
    const mod = formatKeyboardShortcut("mod+a", apple)[0];
    return (
        <PatternPage>
            <PatternSection title="Example" description="Live: the checkbox selects, the action bar shows the count.">
                <MultiSelectExample />
            </PatternSection>
            <PatternSteps
                steps={[
                    { title: "Select", description: `Checkbox in each row, ⇧ selects ranges, ${selectAllKeys} all visible items.` },
                    {
                        title: "Action bar",
                        description:
                            "Appears at the bottom with the count and the actions for all of them. Related actions share a menu, so the bar stays one row.",
                    },
                    {
                        title: "Summary",
                        description:
                            "Where the page has a detail, it shows a summary of the selected items while more than one is selected: counts, the list with a remove button for each, and what the actions also affect.",
                    },
                    {
                        title: "Run",
                        description: "Result in a toast, with Undo. Skipped items are named (“1 archived skipped”).",
                    },
                    { title: "Clear", description: "× or Esc." },
                ]}
            />
            <PatternLinks
                title="Where"
                links={[
                    { label: "Job ads", docsId: "page-types-list--docs" },
                    { label: "Page tree", docsId: "page-types-page-tree--docs" },
                    { label: `Assets (${mod}/⇧ as in the Finder)`, docsId: "page-types-finder--docs" },
                ]}
            />
            <PatternKeyboardShortcuts
                keyboardShortcuts={[
                    { keys: ["⇧", "Click"], description: "Select a range" },
                    { keyboardShortcut: "mod+a", description: "Select all visible items" },
                    { keyboardShortcut: "Escape", description: "Clear the selection" },
                ]}
            />
            <PatternUses pages={["Selection & toggles", "Tables & paging", "Tree", "Menus & messages"]} />
            <PatternRules
                dos={[
                    "Clear the selection when the search or a filter changes.",
                    "Clicking the row opens the item, the checkbox selects it.",
                    "While more than one item is selected, show a summary of them in the detail instead of the active item.",
                    "Say why an action doesn't apply to the selection (`disabledReason`).",
                ]}
                donts={["Bulk actions without a result message.", "Delete as the first action in the bar."]}
            />
        </PatternPage>
    );
}

const meta = {
    title: "Patterns/Multi-select",
    decorators: [appShellDecorator, themeDecorator],
    parameters: {
        docs: {
            description: {
                component:
                    "Select several items and act on all of them. `useSelection` holds the selection, `BulkActionBar` offers the actions, a toast with Undo reports the result.",
            },
        },
    },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Do: clear the selection when the search or a filter changes; open the item on a row click, select it with the checkbox; while more
 *   than one item is selected, show a summary of them in the detail instead of the active item; say why an action doesn't apply.
 * - Don't: run bulk actions without a result message; put Delete first in the bar.
 */
export const Default: Story = {
    render: () => <MultiSelectPage />,
};

/**
 * Shift-click selects the range from the selected row; "Publish" skips the archived item, says so, and Undo restores every status.
 */
export const RangeAndBulkAction: Story = {
    render: () => <MultiSelectPage />,
    play: async ({ canvas }) => {
        await userEvent.keyboard("{Shift>}");
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select QA Engineer" }));
        await userEvent.keyboard("{/Shift}");
        await waitFor(() => expect(canvas.getByText("4 selected")).toBeVisible());

        await userEvent.click(canvas.getByRole("button", { name: "Publish" }));
        await waitFor(() => expect(canvas.getByText("3 published · 1 archived skipped")).toBeVisible());
        const table = canvas.getByRole("table", { name: "Job ads" });
        await expect(within(table).getAllByText("Published")).toHaveLength(4);

        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await waitFor(() => expect(within(table).getAllByText("Published")).toHaveLength(3));
    },
};

/**
 * ⌘A (Ctrl+A) selects all visible items while focus is in the table; Escape clears the selection.
 */
export const Keyboard: Story = {
    render: () => <MultiSelectPage />,
    play: async ({ canvas }) => {
        canvas.getByRole("checkbox", { name: "Select Frontend Developer" }).focus();
        await userEvent.keyboard(`{${storyModKey()}>}a{/${storyModKey()}}`);
        await waitFor(() => expect(canvas.getByText("5 selected")).toBeVisible());
        await expect(canvas.getByRole("checkbox", { name: "Select all job ads" })).toBeChecked();
        await userEvent.keyboard("{Escape}");
        await expect(canvas.getByRole("checkbox", { name: "Select Frontend Developer" })).not.toBeChecked();
    },
};
