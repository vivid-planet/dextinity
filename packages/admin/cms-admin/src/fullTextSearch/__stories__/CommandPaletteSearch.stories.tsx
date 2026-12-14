import { MainContent, MasterLayout } from "@dextinity/admin";
import { Typography } from "@mui/material";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { Header } from "../../common/header/Header";
import { CommandPaletteSearch } from "./CommandPaletteSearch";

const EmptyMenu = () => null;

const renderInMasterLayout: Decorator = (Story) => (
    <MasterLayout headerComponent={Story} menuComponent={EmptyMenu}>
        <MainContent>
            <Typography>Open the search with ⌘K / Ctrl+K and try “unternehmen”, “karriere”, “e-bike” or “xyz”.</Typography>
        </MainContent>
    </MasterLayout>
);

const meta: Meta<typeof CommandPaletteSearch> = {
    component: CommandPaletteSearch,
    title: "fullTextSearch/CommandPaletteSearch",
    decorators: [renderInMasterLayout],
    args: { onSelectResult: fn(), onQuickAction: fn() },
    parameters: { layout: "fullscreen" },
};

export default meta;

type Story = StoryObj<typeof CommandPaletteSearch>;

/**
 * Prototype of the full-text search in the admin header. The gear next to the search input chooses which types are
 * searched. The chips on the right use mock data, the API doesn't return this information yet.
 */
export const Tabs: Story = {
    render: (args) => (
        <Header>
            <CommandPaletteSearch {...args} />
        </Header>
    ),
};

/** The types are wrapping chips instead of tabs. A type can be chosen before typing. */
export const FilterChips: Story = {
    args: { filterStyle: "chips" },
    render: (args) => (
        <Header>
            <CommandPaletteSearch {...args} />
        </Header>
    ),
};

/**
 * The chosen type is a token inside the search input: set it with Tab, a prefix such as `pages:` or the "Search in"
 * suggestions, remove it with Backspace. Typing `>` lists the quick actions.
 */
export const Omnibar: Story = {
    args: { filterStyle: "omnibar" },
    render: (args) => (
        <Header>
            <CommandPaletteSearch {...args} />
        </Header>
    ),
};
