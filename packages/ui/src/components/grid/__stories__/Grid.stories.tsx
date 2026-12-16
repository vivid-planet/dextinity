import type { Meta, StoryObj } from "@storybook/react-vite";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Card } from "../../card/Card";
import { StatTile } from "../../statTile/StatTile";
import { Typography } from "../../typography/Typography";
import { Grid } from "../Grid";
import styles from "./Grid.stories.module.scss";

const meta = {
    component: Grid,
    title: "Foundations/Layout/Grid",
    decorators: [themeDecorator],
    argTypes: {
        gap: { control: "select", options: ["none", "related", "items", "group", "fields", "block", "section"] },
        minItemWidth: { control: "radio", options: ["small", "default", "large"] },
        maxColumns: { control: "radio", options: [2, 3, 4] },
        children: { control: false },
        className: { control: false },
        ref: { control: false },
        render: { control: false },
    },
    render: (args) => (
        <Grid {...args}>
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className={styles.placeholder} />
            ))}
        </Grid>
    ),
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * Cards of an overview, at most two side by side.
 */
export const Cards: Story = {
    args: { maxColumns: 2 },
    render: (args) => (
        <Grid {...args}>
            <Card title="Recently changed" meta="12 pages">
                <Typography>Careers, About us, Imprint</Typography>
            </Card>
            <Card title="Needs attention" meta="3 issues">
                <Typography>2 broken links, 1 missing image</Typography>
            </Card>
            <Card title="Scheduled" meta="2 releases">
                <Typography>Spring campaign, Job fair</Typography>
            </Card>
        </Grid>
    ),
};

/**
 * Small tiles, e.g. key figures.
 */
export const MinItemWidthSmall: Story = {
    args: { minItemWidth: "small", gap: "group" },
    render: (args) => (
        <Grid {...args}>
            <StatTile label="Visits" value="12,480" trend="up" context="+8% this week" />
            <StatTile label="Applications" value={86} trend="up" context="+12 this week" />
            <StatTile label="Open positions" value={14} trend="flat" context="No change" />
            <StatTile label="Broken links" value={2} trend="down" context="−3 this week" />
        </Grid>
    ),
};

export const MinItemWidthLarge: Story = {
    args: { minItemWidth: "large" },
};

/**
 * `maxColumns` caps the columns on wide screens.
 */
export const MaxColumns: Story = {
    args: { maxColumns: 3, minItemWidth: "small" },
};
