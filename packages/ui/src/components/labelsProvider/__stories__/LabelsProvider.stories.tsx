import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, within } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Button } from "../../button/Button";
import { Dialog } from "../../dialog/Dialog";
import { Pagination } from "../../pagination/Pagination";
import { LabelsProvider } from "../LabelsProvider";
import type { UiLabels } from "../uiLabels";

const germanLabels: UiLabels = {
    Dialog: { close: "Schließen" },
    Pagination: {
        navigation: "Seitennavigation",
        pageSize: "Pro Seite",
        range: (from, to, total) => `${from}–${to} von ${total}`,
        previous: "Vorherige Seite",
        next: "Nächste Seite",
        page: (page) => `Seite ${page}`,
    },
};

const meta = {
    component: LabelsProvider,
    title: "Foundations/Labels/LabelsProvider",
    decorators: [themeDecorator],
    args: { labels: germanLabels },
    argTypes: {
        labels: { control: false },
        children: { control: false },
    },
    render: function Render(args) {
        const [page, setPage] = useState(1);
        const [isDialogOpen, setIsDialogOpen] = useState(false);
        return (
            <LabelsProvider {...args}>
                <Pagination page={page} pageSize={10} total={47} onPageChange={setPage} />
                <Button onClick={() => setIsDialogOpen(true)}>Dialog öffnen</Button>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen} title="Beispiel">
                    Inhalt
                </Dialog>
            </LabelsProvider>
        );
    },
} satisfies Meta<typeof LabelsProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * German texts for `Pagination` and `Dialog`, set once for the whole subtree.
 * A text with a value, such as the range or a page button's name, is a function of the value.
 * Keep the `labels` object stable, e.g. as a module constant, so the components don't re-render.
 */
export const Default: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText("1–10 von 47")).toBeInTheDocument();
        await expect(canvas.getByRole("button", { name: "Seite 2" })).toBeInTheDocument();

        await userEvent.click(canvas.getByRole("button", { name: "Dialog öffnen" }));
        await expect(await screen.findByRole("button", { name: "Schließen" })).toBeInTheDocument();
        await userEvent.keyboard("{Escape}");
    },
};

/**
 * A component's own `labels` prop wins over the texts of `LabelsProvider`, and texts that neither sets keep their English default.
 */
export const OwnLabelsWin: Story = {
    args: { labels: { Pagination: { next: "Weiter" } } },
    render: (args) => (
        <LabelsProvider {...args}>
            <Pagination page={1} pageSize={10} total={47} onPageChange={fn()} labels={{ previous: "Zurück" }} />
        </LabelsProvider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole("button", { name: "Zurück" })).toBeInTheDocument();
        await expect(canvas.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
        await expect(canvas.getByRole("button", { name: "Page 2" })).toBeInTheDocument();
    },
};

/**
 * The texts of an inner `LabelsProvider` win over those of an outer one, and the outer texts that the inner one doesn't set stay.
 */
export const InnerProviderWins: Story = {
    args: { labels: { Pagination: { next: "Weiter", previous: "Zurück" } } },
    render: (args) => (
        <LabelsProvider {...args}>
            <LabelsProvider labels={{ Pagination: { next: "Nächste" } }}>
                <Pagination page={1} pageSize={10} total={47} onPageChange={fn()} />
            </LabelsProvider>
        </LabelsProvider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole("button", { name: "Nächste" })).toBeInTheDocument();
        await expect(canvas.getByRole("button", { name: "Zurück" })).toBeInTheDocument();
        await expect(canvas.getByRole("button", { name: "Page 2" })).toBeInTheDocument();
    },
};
