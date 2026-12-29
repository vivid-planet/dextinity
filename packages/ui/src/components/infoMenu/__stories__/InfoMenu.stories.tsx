import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { infoMenuContacts, infoMenuDocumentationHref, infoMenuRelease } from "../../topBar/__stories__/topBarStoryParts";
import { InfoMenu } from "../InfoMenu";
import styles from "./InfoMenu.stories.module.scss";

const meta = {
    component: InfoMenu,
    title: "Shell/Top bar & scope/InfoMenu",
    decorators: [
        themeDecorator,
        (Story) => (
            <div className={styles.stage}>
                <Story />
            </div>
        ),
    ],
    // The test browser denies clipboard access, so the stories write to a stub instead
    beforeEach: () => {
        Object.defineProperty(navigator, "clipboard", { value: { writeText: fn(async () => undefined) }, configurable: true });
        return () => {
            delete (navigator as { clipboard?: unknown }).clipboard;
        };
    },
    render: (args, context) => {
        const [open, setOpen] = useControlledArg(args, "open", context);
        return (
            <InfoMenu
                {...args}
                open={open}
                onOpenChange={(nextOpen) => {
                    setOpen(nextOpen);
                    args.onOpenChange(nextOpen);
                }}
            />
        );
    },
    args: {
        open: false,
        onOpenChange: fn(),
        contacts: infoMenuContacts,
        documentationHref: infoMenuDocumentationHref,
        release: infoMenuRelease,
    },
    argTypes: {
        placement: { control: "select", options: ["bottom-start", "bottom-end", "top-start", "top-end"] },
        contacts: { control: false },
        release: { control: false },
        labels: { control: false },
        className: { control: false },
    },
} satisfies Meta<typeof InfoMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The help button in the top bar, between the AI assistant switch and the user menu. "Help" lists whom to contact and links the
 * documentation; "What's new" shows the changes of the latest release.
 *
 * **Rules**
 *
 * - Name each contact by what it is for, e.g. "Your partner" for the agency that runs the app and "Product support".
 * - Write the changes from the user's view, one sentence each, the most important first. They are grouped by type: new, improved,
 *   fixed.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Help" }));
        await waitFor(() => expect(args.onOpenChange).toHaveBeenLastCalledWith(true));
        const popup = await screen.findByRole("dialog", { name: "Help" });
        await waitFor(() => expect(popup).toHaveFocus());
        await expect(within(popup).getByRole("tab", { name: "Help" })).toHaveAttribute("aria-selected", "true");
        await expect(within(popup).getByRole("link", { name: "support@pixelwerk.example" })).toHaveAttribute(
            "href",
            "mailto:support@pixelwerk.example",
        );
        await expect(within(popup).getByText("All systems operational")).toBeVisible();
        await userEvent.click(within(popup).getByRole("tab", { name: "What's new" }));
        await waitFor(() => expect(within(popup).getByRole("heading", { level: 2, name: "Version 10.17.0" })).toBeVisible());
        // While the tabs change, the panel of the tab before is still there, so this waits until only one is left
        const tabPanel = await within(popup).findByRole("tabpanel");
        // The tab already names the release, so the eyebrow above the version is left out
        await expect(within(tabPanel).queryByText("What's new")).toBeNull();
        const improved = within(popup).getByRole("region", { name: "Improved" });
        await expect(
            within(improved)
                .getAllByRole("listitem")
                .map((item) => item.textContent),
        ).toStrictEqual(["Page tree remembers expanded folders."]);
        await expect(within(popup).getByRole("link", { name: /All release notes/ })).toHaveAttribute("target", "_blank");
    },
};

/**
 * Without a `release`, the popup shows only the contacts and the documentation, without tabs. A contact's e-mail address and phone
 * number each have a copy button that confirms the copy in place. Each contact is a card: what it is for and its name, its status
 * below the name, then how to reach it, with the opening hours last. A long status wraps next to its dot.
 */
export const HelpOnly: Story = {
    args: {
        release: undefined,
        contacts: [
            infoMenuContacts[0],
            {
                ...infoMenuContacts[1],
                status: { label: "Partial outage of the media service, uploads may be delayed", color: "warning" },
            },
        ],
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Help" }));
        const popup = await screen.findByRole("dialog", { name: "Help" });
        await expect(within(popup).queryByRole("tablist")).toBeNull();
        await expect(
            within(popup)
                .getAllByRole("heading", { level: 3 })
                .map((heading) => heading.textContent),
        ).toStrictEqual(["Pixelwerk GmbH", "Dextinity"]);
        await expect(within(popup).getByRole("link", { name: "+43 732 123 456" })).toHaveAttribute("href", "tel:+43732123456");
        await userEvent.click(within(popup).getAllByRole("button", { name: "Copy e-mail address" })[0]);
        await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith("support@pixelwerk.example"));
        await expect(within(popup).getByRole("button", { name: "Copied" })).toBeInTheDocument();
        await expect(
            within(popup)
                .getAllByRole("status")
                .map((status) => status.textContent),
        ).toStrictEqual(["Copied", "", ""]);
        await expect(within(popup).getByRole("link", { name: /Documentation/ })).toHaveAttribute("href", infoMenuDocumentationHref);
    },
};

/**
 * With a `release` but without `contacts` and `documentationHref`, the popup shows only what's new, without tabs. "What's new" then
 * names the popup above the version.
 */
export const WhatsNewOnly: Story = {
    args: {
        contacts: undefined,
        documentationHref: undefined,
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Help" }));
        const popup = await screen.findByRole("dialog", { name: "Help" });
        await expect(within(popup).queryByRole("tablist")).toBeNull();
        await waitFor(() => expect(within(popup).getByRole("heading", { level: 2, name: "Version 10.17.0" })).toBeVisible());
        await expect(within(popup).getByText("What's new")).toBeVisible();
        await expect(within(popup).getByText("24.11.2026")).toBeVisible();
    },
};

/**
 * `labels` replaces the built-in texts, e.g. to translate them.
 */
export const CustomLabels: Story = {
    args: {
        labels: {
            trigger: "Hilfe",
            help: "Hilfe",
            whatsNew: "Neuigkeiten",
            sections: "Hilfe und Neuigkeiten",
            version: "Version",
            changeNew: "Neu",
            changeImproved: "Verbessert",
            changeFix: "Behoben",
        },
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Hilfe" }));
        const popup = await screen.findByRole("dialog", { name: "Hilfe" });
        await expect(within(popup).getByRole("tablist", { name: "Hilfe und Neuigkeiten" })).toBeInTheDocument();
        await userEvent.click(within(popup).getByRole("tab", { name: "Neuigkeiten" }));
        await waitFor(() => expect(within(popup).getByRole("heading", { level: 3, name: "Neu" })).toBeVisible());
    },
};
