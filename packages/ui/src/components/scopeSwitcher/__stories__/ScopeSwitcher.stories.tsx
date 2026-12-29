import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { ScopeSwitcher, type ScopeSwitcherDimension } from "../ScopeSwitcher";
import styles from "./ScopeSwitcher.stories.module.scss";

const countries: ScopeSwitcherDimension = {
    key: "country",
    label: "Country",
    options: [
        { value: "at", label: "Austria", shortLabel: "AT" },
        { value: "de", label: "Germany", shortLabel: "DE" },
        { value: "ch", label: "Switzerland", shortLabel: "CH" },
    ],
};

const languages: ScopeSwitcherDimension = {
    key: "language",
    label: "Language",
    options: [
        { value: "de", label: "German", shortLabel: "de" },
        { value: "en", label: "English", shortLabel: "en" },
        { value: "fr", label: "French", shortLabel: "fr" },
        { value: "it", label: "Italian", shortLabel: "it" },
    ],
};

const areas: ScopeSwitcherDimension = {
    key: "area",
    label: "Area",
    options: [
        { value: "careers", label: "Careers" },
        { value: "corporate", label: "Corporate" },
        { value: "investors", label: "Investors" },
    ],
};

const meta = {
    component: ScopeSwitcher,
    title: "Shell/Top bar & scope/ScopeSwitcher",
    decorators: [
        themeDecorator,
        (Story) => (
            <div className={styles.stage}>
                <Story />
            </div>
        ),
    ],
    render: (args, context) => {
        const [value, setValue] = useControlledArg(args, "value", context);
        const [open, setOpen] = useControlledArg(args, "open", context);
        return (
            <ScopeSwitcher
                {...args}
                value={value}
                onChange={(nextValue) => {
                    setValue(nextValue);
                    args.onChange(nextValue);
                }}
                open={open}
                onOpenChange={(nextOpen) => {
                    setOpen(nextOpen);
                    args.onOpenChange(nextOpen);
                }}
            />
        );
    },
    args: {
        dimensions: [countries, languages],
        value: ["at", "de"],
        onChange: fn(),
        open: false,
        onOpenChange: fn(),
    },
    argTypes: {
        searchable: { control: "boolean" },
        placement: { control: "select", options: ["bottom-start", "bottom-end", "top-start", "top-end"] },
        dimensions: { control: false },
        recent: { control: false },
        scopes: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<typeof ScopeSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The global scope in the top bar: one column per dimension; arrow keys move within a column.
 *
 * **Rules**
 *
 * - The scope is always visible, also while editing, and global for all screens.
 * - Don't add a second scope picker inside a screen.
 * - Ask before switching when there are unsaved changes; the content then fades over in place.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Change scope: Austria · German" }));
        await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(true));
        const french = await screen.findByRole("radio", { name: /French/ });
        await userEvent.click(french);
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["at", "fr"]));
        await expect(french).toHaveAttribute("aria-checked", "true");
        await userEvent.keyboard("{ArrowDown}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["at", "it"]));
    },
};

/**
 * The search finds across all dimensions: "ch fr" finds Switzerland · French. Enter picks the first result and closes the picker.
 */
export const Search: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: /Change scope/ }));
        const search = await screen.findByRole("searchbox", { name: "Search scopes" });
        await userEvent.type(search, "ch fr");
        await waitFor(() => expect(screen.getByRole("button", { name: "Switzerland · French" })).toBeVisible());
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["ch", "fr"]));
        await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(false));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Change scope: Switzerland · French" })).toBeVisible());
    },
};

/**
 * Recently used scopes at the bottom switch with one click.
 */
export const Recent: Story = {
    args: {
        open: true,
        recent: [
            ["de", "de"],
            ["ch", "fr"],
            ["ch", "it"],
        ],
    },
};

/**
 * A third dimension, e.g. the area of a multi-site installation. On phones, where the columns don't fit, the picker shows one dimension
 * after the other and changes the scope after the last. Choose a phone viewport to see it.
 */
export const ThreeDimensions: Story = {
    args: {
        open: true,
        dimensions: [areas, countries, languages],
        value: ["careers", "at", "de"],
    },
};

/**
 * With `scopes`, the picker shows only what exists or what the user has access to, here Austria in German and Switzerland in German and
 * French. The languages follow the picked country.
 */
export const LimitedScopes: Story = {
    args: {
        open: true,
        scopes: [
            ["at", "de"],
            ["ch", "de"],
            ["ch", "fr"],
        ],
        recent: [
            ["ch", "fr"],
            ["de", "de"],
        ],
    },
    play: async ({ args }) => {
        await expect(await screen.findByRole("radio", { name: /Austria/ })).toBeVisible();
        await expect(screen.queryByRole("radio", { name: /Germany/ })).not.toBeInTheDocument();
        await expect(screen.queryByRole("radio", { name: /French/ })).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole("radio", { name: /Switzerland/ }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["ch", "de"]));
        await userEvent.click(await screen.findByRole("radio", { name: /French/ }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["ch", "fr"]));
        await userEvent.click(screen.getByRole("radio", { name: /Austria/ }));
        await waitFor(() => expect(args.onChange).toHaveBeenLastCalledWith(["at", "de"]));
    },
};

/**
 * Without the search, for few scopes.
 */
export const WithoutSearch: Story = {
    args: {
        open: true,
        searchable: false,
    },
};
