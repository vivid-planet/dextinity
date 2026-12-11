import type { Meta, StoryObj } from "@storybook/react-vite";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Button } from "../../button/Button";
import { Card } from "../../card/Card";
import { Field } from "../../field/Field";
import { Grid } from "../../grid/Grid";
import { Icon } from "../../icon/Icon";
import { Input } from "../../input/Input";
import { Stack } from "../../stack/Stack";
import { Typography } from "../../typography/Typography";
import { Section } from "../Section";

const meta = {
    component: Section,
    title: "Foundations/Layout/Section",
    decorators: [themeDecorator],
    args: {
        title: "Notifications",
    },
    argTypes: {
        title: { control: "text" },
        description: { control: "text" },
        actions: {
            control: "select",
            options: ["Button"],
            mapping: {
                Button: (
                    <Button variant="outlined" size="small" startIcon={<Icon name="plus" />}>
                        Add rule
                    </Button>
                ),
            },
        },
        gap: { control: "select", options: ["none", "related", "items", "group", "fields", "block", "section"] },
        children: { control: false },
        className: { control: false },
        slots: { control: false },
        slotProps: { control: false },
        ref: { control: false },
    },
    render: (args) => (
        <Section {...args}>
            <Typography>Changes to pages you edited reach you by email.</Typography>
            <Typography>Comments on your pages reach you in the app.</Typography>
        </Section>
    ),
} satisfies Meta<typeof Section>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDescription: Story = {
    args: { description: "Choose which changes reach you, and where." },
};

/**
 * Actions at the end of the header act on the whole section, e.g. adding an item.
 */
export const WithActions: Story = {
    args: { description: "Choose which changes reach you, and where.", actions: "Button" },
};

/**
 * A part of a long form: `gap="fields"` separates its fields.
 */
export const Fields: Story = {
    args: { title: "Address", description: "Where we send the contract.", gap: "fields" },
    render: (args) => (
        <Section {...args}>
            <Field label="Street">
                <Input />
            </Field>
            <Field label="Postal code">
                <Input />
            </Field>
            <Field label="City">
                <Input />
            </Field>
        </Section>
    ),
};

/**
 * Cards of a section go in a `Grid`.
 */
export const WithGrid: Story = {
    args: { title: "Needs attention", description: "Pages with problems that visitors see." },
    render: (args) => (
        <Section {...args}>
            <Grid maxColumns={3}>
                <Card title="Broken links" meta="2 pages">
                    <Typography>Careers, About us</Typography>
                </Card>
                <Card title="Missing images" meta="1 page">
                    <Typography>Imprint</Typography>
                </Card>
                <Card title="Expired" meta="3 job ads">
                    <Typography>UX Designer, Backend Developer, Intern</Typography>
                </Card>
            </Grid>
        </Section>
    ),
};

/**
 * The sections of a page follow each other in a `Stack` with `gap="section"`.
 */
export const Page: Story = {
    parameters: { controls: { disable: true } },
    render: () => (
        <Stack gap="section">
            <Section title="Personal details" gap="fields">
                <Field label="Name">
                    <Input />
                </Field>
                <Field label="Email">
                    <Input type="email" />
                </Field>
            </Section>
            <Section title="Address" description="Where we send the contract." gap="fields">
                <Field label="Street">
                    <Input />
                </Field>
                <Field label="City">
                    <Input />
                </Field>
            </Section>
        </Stack>
    ),
};
