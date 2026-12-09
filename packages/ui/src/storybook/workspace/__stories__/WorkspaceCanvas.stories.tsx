import type { Meta, StoryObj } from "@storybook/react-vite";

import { Icon } from "../../../components/icon/Icon";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { themeDecorator } from "../../themeDecorator";
import { SegmentedControlStyles } from "./SegmentedControlStyles";
import { SideNavHeaderStyles } from "./SideNavHeaderStyles";

/**
 * What's currently being designed in the workspace. Replace the stories freely; each one shows up in the workspace's story list.
 */
const meta = {
    title: "Workbench/Canvas",
    // The story ids stay as before the rename, so that links and what the browser stored for them keep working
    id: "workspace-canvas",
    tags: ["!autodocs", "!manifest"],
    decorators: [themeDecorator],
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Current: Story = {
    render: () => (
        <PageTypeShell currentId="job-ads">
            <PageHeader
                eyebrow="Content · Careers"
                title="Job ads"
                subtitle="Start here: this page is the Workbench's canvas"
                primaryAction={{ label: "New job ad", icon: <Icon name="plus" /> }}
            />
        </PageTypeShell>
    ),
};

/**
 * Proposals for the segmented control's look; the gray of the current one looks dull in the light themes.
 */
export const SegmentedControlProposals: Story = {
    render: () => <SegmentedControlStyles />,
};

/**
 * Proposals for the navigation's header: how logo, app name, tenant, and the environment label sit at the top of `SideNav`.
 */
export const SideNavHeaderProposals: Story = {
    render: () => <SideNavHeaderStyles />,
};
