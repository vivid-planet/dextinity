import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Checkbox } from "../../checkbox/Checkbox";
import { Field } from "../../field/Field";
import { Input } from "../../input/Input";
import { KeyValueList } from "../../keyValueList/KeyValueList";
import { Panel } from "../../panel/Panel";
import { Stack } from "../../stack/Stack";
import { Split } from "../Split";
import styles from "./Split.stories.module.scss";

function StatusFilter() {
    const [published, setPublished] = useState(true);
    const [draft, setDraft] = useState(false);

    return (
        <Panel title="Filter">
            <Stack gap="items">
                <Checkbox checked={published} onChange={setPublished}>
                    Published
                </Checkbox>
                <Checkbox checked={draft} onChange={setDraft}>
                    Draft
                </Checkbox>
            </Stack>
        </Panel>
    );
}

const meta = {
    component: Split,
    title: "Foundations/Layout/Split",
    decorators: [themeDecorator],
    args: {
        aside: "Placeholder",
    },
    argTypes: {
        aside: {
            control: "select",
            options: ["Placeholder", "Properties"],
            mapping: {
                Placeholder: <div className={styles.placeholder} />,
                Properties: (
                    <Panel title="Properties">
                        <KeyValueList
                            layout="stacked"
                            items={[
                                { key: "Status", value: "Draft" },
                                { key: "Template", value: "Job ad" },
                                { key: "Changed", value: "12 min ago" },
                            ]}
                        />
                    </Panel>
                ),
            },
        },
        asidePosition: { control: "radio", options: ["start", "end"] },
        asideWidth: { control: "radio", options: ["small", "default", "large"] },
        gap: { control: "select", options: ["none", "related", "items", "group", "fields", "block", "section"] },
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
        ref: { control: false },
    },
    render: (args) => (
        <Split {...args}>
            <div className={styles.placeholder} />
        </Split>
    ),
} satisfies Meta<typeof Split>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/**
 * A form with the properties of what it edits beside it. Make the window narrow to see the properties move below the form.
 */
export const FormWithProperties: Story = {
    args: { aside: "Properties" },
    render: (args) => (
        <Split {...args}>
            <Panel title="Job ad">
                <Stack gap="fields">
                    <Field label="Title">
                        <Input />
                    </Field>
                    <Field label="Location">
                        <Input />
                    </Field>
                    <Field label="Department">
                        <Input />
                    </Field>
                </Stack>
            </Panel>
        </Split>
    ),
};

/**
 * Filters before the results: the aside comes first, also when it moves above the results in narrow containers.
 */
export const AsidePositionStart: Story = {
    args: { asidePosition: "start", asideWidth: "small" },
    render: (args) => (
        <Split {...args} aside={<StatusFilter />}>
            <div className={styles.placeholder} />
        </Split>
    ),
};

export const AsideWidthSmall: Story = {
    args: { asideWidth: "small" },
};

export const AsideWidthLarge: Story = {
    args: { asideWidth: "large" },
};
