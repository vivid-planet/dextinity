import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "../../../components/button/Button";
import { Card } from "../../../components/card/Card";
import { CardRow } from "../../../components/card/CardRow";
import { Chip } from "../../../components/chip/Chip";
import { Field } from "../../../components/field/Field";
import { Grid } from "../../../components/grid/Grid";
import { Icon } from "../../../components/icon/Icon";
import { Inline } from "../../../components/inline/Inline";
import { Input } from "../../../components/input/Input";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { Panel } from "../../../components/panel/Panel";
import { Section } from "../../../components/section/Section";
import { Split } from "../../../components/split/Split";
import { Stack } from "../../../components/stack/Stack";
import { StatTile } from "../../../components/statTile/StatTile";
import { Typography } from "../../../components/typography/Typography";
import { themeDecorator } from "../../../storybook/themeDecorator";

const meta = {
    title: "Patterns/Page layout",
    tags: ["!dev", "!autodocs", "!manifest"],
    decorators: [themeDecorator],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Dashboard: Story = {
    render: () => (
        <Stack gap="section">
            <Grid minItemWidth="small">
                <StatTile value={128} label="Open positions" trend="up" context="12 more than last month" />
                <StatTile value={23} label="Pages" context="3 unpublished" />
                <StatTile value={98} unit="%" label="Translated" trend="flat" context="Compared with last week" />
                <StatTile value={4} label="Submissions" trend="down" context="Waiting for review" />
            </Grid>
            <Grid maxColumns={2}>
                <Card title="Recently edited">
                    <CardRow title="Senior UX Designer" subtitle="Job ads" href="#ux-designer" />
                    <CardRow title="About us" subtitle="/about-us" href="#about-us" />
                    <CardRow title="Vienna" subtitle="Locations" href="#vienna" />
                </Card>
                <Card title="Waiting for review">
                    <CardRow title="Application from Anna Klein" subtitle="Senior UX Designer" href="#anna-klein" />
                    <CardRow title="Application from Ben Wolf" subtitle="Frontend Developer" href="#ben-wolf" />
                </Card>
            </Grid>
        </Stack>
    ),
};

export const CardsInASection: Story = {
    render: () => (
        <Section
            title="Locations"
            description="Where the company has offices."
            actions={
                <Button variant="outlined" size="small" startIcon={<Icon name="plus" />}>
                    Add location
                </Button>
            }
        >
            <Grid>
                {[
                    { city: "Vienna", positions: 12, team: "Design, Development" },
                    { city: "Salzburg", positions: 5, team: "Development" },
                    { city: "Munich", positions: 3, team: "Sales" },
                ].map((location) => (
                    <Panel key={location.city} title={location.city} variant="solid">
                        <KeyValueList
                            items={[
                                { key: "Open positions", value: location.positions },
                                { key: "Teams", value: location.team },
                            ]}
                        />
                    </Panel>
                ))}
            </Grid>
        </Section>
    ),
};

export const FormWithAside: Story = {
    render: () => (
        <Split
            aside={
                <Panel title="Status">
                    <Stack>
                        <KeyValueList
                            layout="stacked"
                            items={[
                                { key: "Published", value: "12 Nov 2026" },
                                { key: "Last saved", value: "Today, 09:41 by Anna Klein" },
                            ]}
                        />
                        <Inline>
                            <Button variant="outlined" size="small">
                                Unpublish
                            </Button>
                        </Inline>
                    </Stack>
                </Panel>
            }
        >
            <Panel>
                <Stack gap="section">
                    <Section title="Position" gap="fields">
                        <Field label="Title" required>
                            <Input defaultValue="Senior UX Designer" />
                        </Field>
                        <Grid minItemWidth="small" maxColumns={2} gap="fields">
                            <Field label="Location" required>
                                <Input defaultValue="Vienna" />
                            </Field>
                            <Field label="Salary" description="Required in Austria.">
                                <Input defaultValue="58,000" />
                            </Field>
                        </Grid>
                    </Section>
                    <Section title="Contact" description="Who answers questions about the position." gap="fields">
                        <Field label="Name">
                            <Input defaultValue="Anna Klein" />
                        </Field>
                        <Field label="Email">
                            <Input type="email" defaultValue="anna.klein@example.com" />
                        </Field>
                    </Section>
                    <Inline justify="end">
                        <Button variant="outlined">Cancel</Button>
                        <Button type="submit">Save</Button>
                    </Inline>
                </Stack>
            </Panel>
        </Split>
    ),
};

export const ContentOfAPanel: Story = {
    render: () => (
        <Panel title="Senior UX Designer" description="Job ad · Vienna">
            <Stack>
                <Typography variant="body">You shape the interfaces of our products, from the first sketch to the finished component.</Typography>
                <Inline gap="related">
                    <Chip size="small" variant="outlined">
                        Full time
                    </Chip>
                    <Chip size="small" variant="outlined">
                        Remote possible
                    </Chip>
                    <Chip size="small" color="success">
                        Published
                    </Chip>
                </Inline>
                <Inline justify="spaceBetween">
                    <Typography variant="small">Edited today by Anna Klein</Typography>
                    <Inline>
                        <Button variant="text" size="small">
                            Duplicate
                        </Button>
                        <Button variant="outlined" size="small">
                            Edit
                        </Button>
                    </Inline>
                </Inline>
            </Stack>
        </Panel>
    ),
};
