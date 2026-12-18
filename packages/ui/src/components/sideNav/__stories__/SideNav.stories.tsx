import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { ProductLogo, ProductSign } from "../../../storybook/ProductLogo";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { SideNavHeader } from "../../sideNavHeader/SideNavHeader";
import { getSideNavAncestorIds } from "../getSideNavAncestorIds";
import { SideNav } from "../SideNav";
import styles from "./SideNav.stories.module.scss";
import { sideNavGroups } from "./sideNavStoryData";

const meta = {
    component: SideNav,
    title: "Shell/Navigation/SideNav",
    decorators: [
        themeDecorator,
        (Story) => (
            <div className={styles.stage}>
                <Story />
            </div>
        ),
    ],
    parameters: { layout: "fullscreen" },
    render: (args, context) => {
        const [currentId, setCurrentId] = useControlledArg(args, "currentId", context);
        const [expandedIds, setExpandedIds] = useControlledArg(args, "expandedIds", context);
        const [collapsed, setCollapsed] = useControlledArg(args, "collapsed", context);
        return (
            <SideNav
                {...args}
                currentId={currentId}
                expandedIds={expandedIds}
                onExpandedIdsChange={(nextExpandedIds) => {
                    setExpandedIds(nextExpandedIds);
                    args.onExpandedIdsChange(nextExpandedIds);
                }}
                onNavigate={(item, event) => {
                    event.preventDefault();
                    setCurrentId(item.id);
                    args.onNavigate(item, event);
                }}
                collapsed={collapsed ?? false}
                onCollapsedChange={
                    args.onCollapsedChange == null
                        ? undefined
                        : (nextCollapsed) => {
                              setCollapsed(nextCollapsed);
                              args.onCollapsedChange?.(nextCollapsed);
                          }
                }
            />
        );
    },
    args: {
        header: <SideNavHeader logo={<ProductLogo />} logoMark={<ProductSign />} />,
        groups: sideNavGroups,
        currentId: "job-ads",
        expandedIds: getSideNavAncestorIds(sideNavGroups, "job-ads"),
        onExpandedIdsChange: fn(),
        onNavigate: fn(),
        onCollapsedChange: fn(),
    },
    argTypes: {
        collapsed: { control: "boolean" },
        header: { control: false },
        groups: { control: false },
        labels: { control: false },
        className: { control: false },
        slots: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof SideNav>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * App header with logo, app name, and tenant, then groups with up to three levels. The current entry's ancestors start open, via
 * `getSideNavAncestorIds`.
 *
 * **Rules**
 *
 * - Up to three levels; long labels may wrap.
 * - Icons only on the first level.
 * - Open the current entry's ancestors automatically.
 * - Don't add a fourth level, repeat a label in different groups, or give an entry with sub-entries a target of its own.
 */
export const Default: Story = {
    play: async ({ args, canvas }) => {
        const website = canvas.getByRole("button", { name: "Website" });
        await expect(website).toHaveAttribute("aria-expanded", "true");
        await expect(canvas.getByRole("link", { name: "Job ads" })).toHaveAttribute("aria-current", "page");

        await userEvent.click(canvas.getByRole("button", { name: "Structure" }));
        await waitFor(() => expect(args.onExpandedIdsChange).toHaveBeenLastCalledWith(["website", "careers", "structure"]));
        await userEvent.click(canvas.getByRole("link", { name: "Main navigation" }));
        await waitFor(() => expect(args.onNavigate).toHaveBeenLastCalledWith(expect.objectContaining({ id: "main-navigation" }), expect.anything()));
        await expect(canvas.getByRole("link", { name: "Main navigation" })).toHaveAttribute("aria-current", "page");
    },
};

/**
 * With the app name and the tenant below the logo, for when the logo names only the company, not the app. `SideNavHeader` shows the
 * other variants of the header.
 */
export const WithAppName: Story = {
    args: {
        header: <SideNavHeader logo={<ProductLogo />} logoMark={<ProductSign />} title="Career portal" subtitle="Example Ltd · Production" />,
    },
};

/**
 * Only icons, each with its name as a tooltip; entries with sub-entries open them as a menu next to the rail.
 */
export const Collapsed: Story = {
    args: {
        collapsed: true,
    },
    play: async ({ args, canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Website" }));
        const menu = await screen.findByRole("menu");
        await waitFor(() => expect(menu).toBeVisible());
        await userEvent.click(screen.getByRole("menuitem", { name: "Locations" }));
        await waitFor(() => expect(args.onNavigate).toHaveBeenLastCalledWith(expect.objectContaining({ id: "locations" }), expect.anything()));
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    },
};

/**
 * Without `onCollapsedChange`, the footer with the collapse button is left out.
 */
export const WithoutCollapse: Story = {
    args: {
        onCollapsedChange: undefined,
    },
};

/**
 * Closed sub-entries are out of the tab order; Enter or Space on an entry with sub-entries opens them.
 */
export const Keyboard: Story = {
    args: {
        currentId: "dashboard",
        expandedIds: [],
    },
    play: async ({ canvas }) => {
        const website = canvas.getByRole("button", { name: "Website" });
        canvas.getByRole("link", { name: "Overview" }).focus();
        await userEvent.tab();
        await expect(website).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await expect(website).toHaveAttribute("aria-expanded", "true");
        await userEvent.tab();
        await expect(canvas.getByRole("link", { name: "Page tree" })).toHaveFocus();
    },
};

/** The ancestors of `element` up to the SideNav's scroll area whose clip cuts off the element's focus ring. */
function ancestorsClippingFocusRing(element: HTMLElement) {
    const ringWidth = Math.max(
        0,
        ...[...getComputedStyle(element).boxShadow.matchAll(/0px 0px 0px (\d+(?:\.\d+)?)px/g)].map((match) => Number(match[1])),
    );
    const ring = element.getBoundingClientRect();
    const clipping: HTMLElement[] = [];
    for (let ancestor = element.parentElement; ancestor != null; ancestor = ancestor.parentElement) {
        const { overflowY } = getComputedStyle(ancestor);
        if (overflowY === "auto" || overflowY === "scroll") {
            break;
        }
        if (overflowY === "visible") {
            continue;
        }
        const clip = ancestor.getBoundingClientRect();
        if (
            ring.left - ringWidth < clip.left ||
            ring.top - ringWidth < clip.top ||
            ring.right + ringWidth > clip.right ||
            ring.bottom + ringWidth > clip.bottom
        ) {
            clipping.push(ancestor);
        }
    }
    return { ringWidth, clipping };
}

/**
 * The focus ring of a sub-entry follows the entry's own shape, also for the current entry and on the third level; the open sub-entries
 * don't cut it off.
 */
export const FocusRing: Story = {
    args: {
        currentId: "main-navigation",
        expandedIds: ["website", "careers", "structure"],
    },
    play: async ({ canvas }) => {
        canvas.getByRole("button", { name: "Structure" }).focus();
        await userEvent.tab();
        const mainNavigation = canvas.getByRole("link", { name: "Main navigation" });
        await expect(mainNavigation).toHaveFocus();
        await waitFor(() => expect(ancestorsClippingFocusRing(mainNavigation)).toStrictEqual({ ringWidth: 4, clipping: [] }));

        await userEvent.tab();
        const footer = canvas.getByRole("link", { name: /Footer and legal pages/ });
        await expect(footer).toHaveFocus();
        await expect(ancestorsClippingFocusRing(footer)).toStrictEqual({ ringWidth: 4, clipping: [] });

        const locations = canvas.getByRole("link", { name: "Locations" });
        locations.focus();
        await expect(ancestorsClippingFocusRing(locations)).toStrictEqual({ ringWidth: 4, clipping: [] });

        const structure = canvas.getByRole("button", { name: "Structure" });
        const structureBox = structure.getBoundingClientRect();
        await expect(document.elementFromPoint(structureBox.left + structureBox.width / 2, structureBox.bottom - 1)).toBe(structure);
    },
};
