import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { Panel } from "../../panel/Panel";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import horizontalScrollStyles from "./horizontalScroll.module.scss";
import scrollContainerStyles from "./scrollContainer.module.scss";
import tableRootMeta, { ScrollContainer, StickyHeader } from "./TableRoot.stories";

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: tableRootMeta.decorators,
    args: tableRootMeta.args,
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

const jobAds = Array.from({ length: 24 }, (_, index) => ({ id: String(index + 1), title: `Job ad ${index + 1}` }));

function JobAdsTable(props: ComponentProps<typeof TableRoot>) {
    return (
        <TableRoot {...props}>
            <TableHeader>
                <TableHeaderCell>Title</TableHeaderCell>
            </TableHeader>
            <TableBody>
                {jobAds.map((jobAd) => (
                    <TableRow key={jobAd.id}>
                        <TableCell>{jobAd.title}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </TableRoot>
    );
}

const narrowDecorator: Decorator = (Story) => (
    <div className={horizontalScrollStyles.narrow}>
        <Story />
    </div>
);

export const StickyHeaderKeepsFocusedRowInView: Story = {
    args: StickyHeader.args,
    render: StickyHeader.render,
    play: async ({ canvas }) => {
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const links = canvas.getAllByRole("link");
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + links[4].getBoundingClientRect().top - stickyOffset - 4, behavior: "instant" });
            links[5].focus({ preventScroll: true });
            await userEvent.tab({ shift: true });
            await expect(links[4]).toHaveFocus();
            await waitFor(() => {
                const linkRect = links[4].getBoundingClientRect();
                expect(links[4].contains(document.elementFromPoint(linkRect.left + 4, linkRect.top + 4))).toBe(true);
            });
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const StickyHeaderFollowsPageWhileTableScrollsHorizontally: Story = {
    args: StickyHeader.args,
    decorators: [narrowDecorator],
    render: StickyHeader.render,
    play: async ({ canvas }) => {
        await canvas.findByRole("region", { name: "Job ads" });
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(stickyOffset, 0));
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const StickyHeaderFollowsContentAboveWhileTableScrollsHorizontally: Story = {
    args: StickyHeader.args,
    decorators: [
        (Story) => (
            <>
                <div data-testid="content-above" />
                <div className={horizontalScrollStyles.narrow}>
                    <Story />
                </div>
            </>
        ),
    ],
    render: StickyHeader.render,
    play: async ({ canvas }) => {
        await canvas.findByRole("region", { name: "Job ads" });
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const contentAbove = canvas.getByTestId("content-above");
        // Without scroll anchoring, as in Safari, content above moves the table without a scroll event
        document.documentElement.style.overflowAnchor = "none";
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(0, 0));
            contentAbove.style.blockSize = "200px";
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(0, 0));
        } finally {
            document.documentElement.style.removeProperty("overflow-anchor");
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const StickyHeaderFollowsScrollContainerWhileTableScrollsHorizontally: Story = {
    args: { "aria-label": "Open job ads" },
    decorators: [narrowDecorator],
    render: ScrollContainer.render,
    play: async ({ canvas, canvasElement }) => {
        await canvas.findByRole("region", { name: "Open job ads" });
        const [container] = canvasElement.getElementsByClassName(scrollContainerStyles.scrollContainer);
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const containerTop = container.getBoundingClientRect().top + container.clientTop;
        await expect(containerTop).toBeGreaterThan(8);

        // The table's top is above the container's top but still below the window's top
        container.scrollTop += canvas.getByRole("table").getBoundingClientRect().top - containerTop / 2;
        await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(containerTop, 0));
    },
};

export const StickyHeaderFollowsPageInPanelWithoutPadding: Story = {
    args: { columnWidths: [{ minWidth: 200 }] },
    render: (args) => (
        <Panel title="Job ads" padding="none">
            <JobAdsTable {...args} />
        </Panel>
    ),
    play: async ({ canvas }) => {
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(stickyOffset, 0));
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const StickyHeaderFollowsPageInCollapsiblePanel: Story = {
    args: { columnWidths: [{ minWidth: 200 }] },
    render: (args) => (
        <Panel title="Job ads" collapsible>
            <JobAdsTable {...args} />
        </Panel>
    ),
    play: async ({ canvas }) => {
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(stickyOffset, 0));
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const StickyHeaderIgnoresPageOffsetInScrollContainer: Story = {
    args: { "aria-label": "Open job ads" },
    decorators: [
        (Story) => (
            <div style={{ "--dextinity-table-root-sticky-offset": "84px", "--dextinity-layout-sticky-stack": "48px" }}>
                <Story />
            </div>
        ),
    ],
    render: ScrollContainer.render,
    play: async ({ canvas, canvasElement }) => {
        const [container] = canvasElement.getElementsByClassName(scrollContainerStyles.scrollContainer);
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const containerTop = container.getBoundingClientRect().top + container.clientTop;

        container.scrollTop += 300;
        await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(containerTop, 0));
    },
};
