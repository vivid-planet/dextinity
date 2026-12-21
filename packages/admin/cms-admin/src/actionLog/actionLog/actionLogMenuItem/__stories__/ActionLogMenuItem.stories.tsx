import { CrudMoreActionsMenu } from "@dextinity/admin";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { ActionLogDialogProvider } from "../ActionLogDialogProvider";
import { ActionLogMenuItem } from "../ActionLogMenuItem";

type Story = StoryObj<typeof ActionLogMenuItem>;

const meta: Meta<typeof ActionLogMenuItem> = {
    component: ActionLogMenuItem,
    tags: ["!autodocs"],
    title: "actionLog/actionLog/actionLogMenuItem/ActionLogMenuItem",
    decorators: [
        (Story) => (
            <ActionLogDialogProvider>
                <Story />
            </ActionLogDialogProvider>
        ),
    ],
};

export default meta;

export const OpenInDialog: Story = {
    render: () => (
        <CrudMoreActionsMenu
            overallActions={[
                <ActionLogMenuItem
                    key="actionLog"
                    openIn="dialog"
                    entity="News"
                    entityId="550e8400-e29b-41d4-a716-446655440002"
                    name="Release 9.0"
                />,
            ]}
        />
    ),
};
