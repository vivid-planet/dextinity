import type { Meta, StoryObj } from "@storybook/react-vite";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Button } from "../../button/Button";
import { Chip } from "../../chip/Chip";
import { Typography } from "../../typography/Typography";
import { Inline } from "../Inline";
import styles from "./Inline.stories.module.scss";

const meta = {
    component: Inline,
    title: "Foundations/Layout/Inline",
    decorators: [themeDecorator],
    argTypes: {
        gap: { control: "select", options: ["none", "related", "items", "group", "fields", "block", "section"] },
        align: { control: "select", options: ["center", "start", "end", "baseline", "stretch"] },
        justify: { control: "select", options: ["start", "center", "end", "spaceBetween"] },
        singleLine: { control: "boolean" },
        children: { control: false },
        className: { control: false },
        ref: { control: false },
        render: { control: false },
    },
    render: (args) => (
        <Inline {...args}>
            <div className={styles.placeholder} />
            <div className={styles.placeholder} />
            <div className={styles.placeholder} />
        </Inline>
    ),
} satisfies Meta<typeof Inline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * The actions at the end of a form or a dialog, the main action last.
 */
export const JustifyEnd: Story = {
    args: { justify: "end" },
    render: (args) => (
        <Inline {...args}>
            <Button variant="text">Cancel</Button>
            <Button>Save</Button>
        </Inline>
    ),
};

/**
 * A heading with its actions at the other edge.
 */
export const JustifySpaceBetween: Story = {
    args: { justify: "spaceBetween" },
    render: (args) => (
        <Inline {...args}>
            <Typography variant="title">Open positions</Typography>
            <Button variant="outlined">New position</Button>
        </Inline>
    ),
};

export const JustifyCenter: Story = {
    args: { justify: "center" },
};

/**
 * `related` with `baseline` puts a title and its meta on one text line.
 */
export const AlignBaseline: Story = {
    args: { gap: "related", align: "baseline" },
    render: (args) => (
        <Inline {...args}>
            <Typography variant="title">Pages</Typography>
            <Typography variant="small">128 total</Typography>
        </Inline>
    ),
};

/**
 * Items wrap onto the next line when the row gets too narrow.
 */
export const Wrapping: Story = {
    render: (args) => (
        <Inline {...args}>
            {["Remote", "Full-time", "Vienna", "Design", "Senior", "Hybrid", "English", "German", "Part-time", "Salzburg"].map((tag) => (
                <Chip key={tag}>{tag}</Chip>
            ))}
        </Inline>
    ),
};

/**
 * `singleLine` keeps the items on one line; give the item that may shrink `min-inline-size: 0`.
 */
export const SingleLine: Story = {
    args: { singleLine: true },
};
