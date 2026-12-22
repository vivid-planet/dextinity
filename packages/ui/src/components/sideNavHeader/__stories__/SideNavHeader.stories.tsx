import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { ProductLogo, ProductSign } from "../../../storybook/ProductLogo";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { sideNavGroups } from "../../sideNav/__stories__/sideNavStoryData";
import { getSideNavAncestorIds } from "../../sideNav/getSideNavAncestorIds";
import { SideNav } from "../../sideNav/SideNav";
import { SideNavHeader } from "../SideNavHeader";
import styles from "./SideNavHeader.stories.module.scss";
import { StoryCustomerLogo, StoryPartnerLogo } from "./sideNavHeaderStoryLogos";

const logos = {
    "Product logo": <ProductLogo />,
    "Product sign": <ProductSign />,
};

const meta = {
    component: SideNavHeader,
    title: "Shell/Navigation/SideNavHeader",
    decorators: [
        themeDecorator,
        (Story) => (
            <div className={styles.stage}>
                <Story />
            </div>
        ),
    ],
    parameters: { layout: "fullscreen" },
    render: (args) => {
        const [currentId, setCurrentId] = useState("job-ads");
        const [expandedIds, setExpandedIds] = useState(getSideNavAncestorIds(sideNavGroups, "job-ads"));
        const [collapsed, setCollapsed] = useState(false);
        return (
            <SideNav
                header={<SideNavHeader {...args} />}
                groups={sideNavGroups}
                currentId={currentId}
                expandedIds={expandedIds}
                onExpandedIdsChange={setExpandedIds}
                onNavigate={(item, event) => {
                    event.preventDefault();
                    setCurrentId(item.id);
                }}
                collapsed={collapsed}
                onCollapsedChange={setCollapsed}
            />
        );
    },
    args: {
        logo: <ProductLogo />,
        logoMark: <ProductSign />,
    },
    argTypes: {
        logo: { control: "select", options: Object.keys(logos), mapping: logos },
        logoMark: { control: "select", options: ["Product sign"], mapping: { "Product sign": <ProductSign /> } },
        title: { control: "text" },
        subtitle: { control: "text" },
        layout: { control: "radio", options: ["stacked", "inline"] },
        subtitleVariant: { control: "radio", options: ["text", "tag"] },
        customerLogo: { control: "select", options: ["Customer logo"], mapping: { "Customer logo": <StoryCustomerLogo /> } },
        managedBy: { control: "select", options: ["Partner logo"], mapping: { "Partner logo": <StoryPartnerLogo /> } },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof SideNavHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Only the product logo, for when it names the app.
 *
 * **Rules**
 *
 * - Show the app name only here, never in the top bar.
 * - Add the app name only when the logo doesn't name the app.
 * - Keep the short text short: tenant and environment at most.
 */
export const Default: Story = {};

/**
 * With the app name and a short text below the logo, for when the logo names only the company, not the app.
 */
export const WithAppName: Story = {
    args: {
        title: "Careers",
        subtitle: "Example Ltd · Production",
    },
};

/**
 * The product's sign next to app name and short text, for a lower header that leaves the entries more room.
 */
export const Inline: Story = {
    args: {
        logo: <ProductSign />,
        title: "Careers",
        subtitle: "Example Ltd · Production",
        layout: "inline",
    },
};

/**
 * The short text as a small tag, so it reads as context rather than as a second title.
 */
export const SubtitleAsTag: Story = {
    args: {
        title: "Careers",
        subtitle: "Example Ltd · Production",
        subtitleVariant: "tag",
    },
};

/**
 * Below a line, the logo of the customer the app runs for and of the partner that looks after it, for a product run by a partner.
 */
export const WithCustomer: Story = {
    args: {
        customerLogo: <StoryCustomerLogo />,
        managedBy: <StoryPartnerLogo />,
    },
};
