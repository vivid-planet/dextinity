import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, waitFor } from "storybook/test";

import { ScopeSwitcher } from "../ScopeSwitcher";
import scopeSwitcherMeta, { OnPhones } from "./ScopeSwitcher.stories";

const meta = {
    component: ScopeSwitcher,
    title: "Shell/Top bar & scope/ScopeSwitcher",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: scopeSwitcherMeta.decorators,
    render: scopeSwitcherMeta.render,
    args: scopeSwitcherMeta.args,
} satisfies Meta<typeof ScopeSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PickerFillsTheScreenOnPhones: Story = {
    ...OnPhones,
    args: { ...OnPhones.args, open: true },
    play: async () => {
        const picker = await screen.findByRole("dialog", { name: "Change scope" });
        await waitFor(() => expect(picker.getBoundingClientRect().left).toBe(0));
        await expect(picker.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
        await expect(picker.getBoundingClientRect().height).toBe(window.innerHeight);
    },
};
