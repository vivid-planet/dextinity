import type { Meta, StoryObj } from "@storybook/react-vite";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Button } from "../../button/Button";
import { Field } from "../../field/Field";
import { Input } from "../../input/Input";
import { Typography } from "../../typography/Typography";
import { Stack } from "../Stack";
import styles from "./Stack.stories.module.scss";

const meta = {
    component: Stack,
    title: "Foundations/Layout/Stack",
    decorators: [themeDecorator],
    argTypes: {
        gap: { control: "select", options: ["none", "related", "items", "group", "fields", "block", "section"] },
        align: { control: "select", options: ["stretch", "start", "center", "end"] },
        children: { control: false },
        className: { control: false },
        ref: { control: false },
        render: { control: false },
    },
    render: (args) => (
        <Stack {...args}>
            <div className={styles.placeholder} />
            <div className={styles.placeholder} />
            <div className={styles.placeholder} />
        </Stack>
    ),
} satisfies Meta<typeof Stack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * `related` keeps the parts of one thing together, e.g. a heading and the sentence that explains it.
 */
export const Related: Story = {
    args: { gap: "related" },
    render: (args) => (
        <Stack {...args}>
            <Typography variant="section">Notifications</Typography>
            <Typography variant="small">Choose which changes reach you by email.</Typography>
        </Stack>
    ),
};

/**
 * `fields` separates the fields of a form.
 */
export const Fields: Story = {
    args: { gap: "fields" },
    render: (args) => (
        <Stack {...args}>
            <Field label="First name">
                <Input />
            </Field>
            <Field label="Last name">
                <Input />
            </Field>
            <Field label="Email" description="We send the confirmation here.">
                <Input type="email" />
            </Field>
        </Stack>
    ),
};

/**
 * `section` separates the sections of a page or a long form; each section is a `Stack` of its own.
 */
export const Sections: Story = {
    args: { gap: "section" },
    render: (args) => (
        <Stack {...args}>
            <Stack gap="fields" render={<section aria-labelledby="stack-personal" />}>
                <Typography variant="section" id="stack-personal">
                    Personal details
                </Typography>
                <Field label="Name">
                    <Input />
                </Field>
            </Stack>
            <Stack gap="fields" render={<section aria-labelledby="stack-address" />}>
                <Typography variant="section" id="stack-address">
                    Address
                </Typography>
                <Field label="Street">
                    <Input />
                </Field>
            </Stack>
        </Stack>
    ),
};

/**
 * `start` lets each item keep its own width, e.g. a button below a text.
 */
export const AlignStart: Story = {
    args: { align: "start" },
    render: (args) => (
        <Stack {...args}>
            <Typography>No pages match the filter.</Typography>
            <Button variant="outlined">Reset filter</Button>
        </Stack>
    ),
};

export const AlignCenter: Story = {
    args: { align: "center" },
    render: (args) => (
        <Stack {...args}>
            <Typography>No pages match the filter.</Typography>
            <Button variant="outlined">Reset filter</Button>
        </Stack>
    ),
};

export const AlignEnd: Story = {
    args: { align: "end" },
    render: (args) => (
        <Stack {...args}>
            <Typography>No pages match the filter.</Typography>
            <Button variant="outlined">Reset filter</Button>
        </Stack>
    ),
};
