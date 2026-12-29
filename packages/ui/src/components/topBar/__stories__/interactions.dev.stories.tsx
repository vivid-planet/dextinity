import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Button } from "../../button/Button";
import { Popover } from "../../popover/Popover";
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

function WidePopover() {
    const [open, setOpen] = useState(false);
    return (
        <Popover
            aria-label="Wide popup"
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={<Button>Open</Button>}
            style={{ inlineSize: "calc(100vw - 24px)", maxInlineSize: "none" }}
        >
            Wide content
        </Popover>
    );
}

export const PopupKeepsToTheBarsStartEdgeOnPhones: Story = {
    ...Default,
    args: { scope: <WidePopover /> },
    globals: { viewport: { value: "mobile2" } },
    play: async ({ canvasElement }) => {
        const bar = canvasElement.querySelector("header") as HTMLElement;
        await userEvent.click(within(bar).getByRole("button", { name: "Open" }));
        const popup = await screen.findByRole("dialog");
        // The popup is wider than the bar on a phone, so only its start edge can keep to the bar
        await waitFor(() => expect(popup.getBoundingClientRect().left).toBeGreaterThanOrEqual(bar.getBoundingClientRect().left));
    },
};
