import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { TopBar } from "../TopBar";
import topBarMeta, { Default } from "./TopBar.stories";

const meta = {
    component: TopBar,
    title: "Shell/Top bar & scope/TopBar",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: topBarMeta.decorators,
    parameters: topBarMeta.parameters,
    args: topBarMeta.args,
} satisfies Meta<typeof TopBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PopupKeepsToTheBarsStartEdgeOnPhones: Story = {
    ...Default,
    globals: { viewport: { value: "mobile2" } },
    play: async ({ canvasElement }) => {
        const bar = canvasElement.querySelector("header") as HTMLElement;
        await userEvent.click(within(bar).getByRole("button", { name: /Austria|AT/ }));
        const popup = await screen.findByRole("dialog");
        // The scope's popup is wider than the bar on a phone, so only its start edge can keep to the bar
        await waitFor(() => expect(popup.getBoundingClientRect().left).toBeGreaterThanOrEqual(bar.getBoundingClientRect().left));
    },
};
