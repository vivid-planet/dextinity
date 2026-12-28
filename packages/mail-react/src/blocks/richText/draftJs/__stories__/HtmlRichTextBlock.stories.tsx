import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlMailRoot } from "../../../../components/mailRoot/MjmlMailRoot.js";
import { MjmlSection } from "../../../../components/section/MjmlSection.js";
import { MjmlColumn, MjmlRaw } from "../../../../index.js";
import { registerStyles } from "../../../../styles/registerStyles.js";
import { createTheme } from "../../../../theme/createTheme.js";
import { ThemeProvider } from "../../../../theme/ThemeProvider.js";
import type { Theme } from "../../../../theme/themeTypes.js";
import { css } from "../../../../utils/css.js";
import { createRichTextBlock } from "../createRichTextBlock.js";
import {
    bulletedListBlockData,
    exampleBlockData,
    headlinesOnlyBlockData,
    highlightBlockData,
    listSizesBlockData,
    listSpacingBlockData,
    listVarietyBlockData,
    nestedListBlockData,
} from "./exampleBlockData.js";

const { HtmlRichTextBlock } = createRichTextBlock();

type Story = StoryObj<typeof HtmlRichTextBlock>;

const config: Meta<typeof HtmlRichTextBlock> = {
    title: "Blocks/HtmlRichTextBlock",
    component: HtmlRichTextBlock,
    tags: ["autodocs"],
    parameters: {
        docs: {
            description: {
                // Duplicates the TSDoc on HtmlRichTextBlock in createRichTextBlock.tsx — Storybook cannot read it from factory return type properties. Update both when the description changes.
                component:
                    "Renders CMS RichText block data (draft-js raw content) as one `HtmlText` div per draft block, for raw-HTML contexts such as `MjmlRaw`. Inside `MjmlRaw` in an `MjmlColumn`, place `HtmlRichTextBlock` in a `<tr>` and `<td>` of its own.",
            },
        },
    },
};

export default config;

/** A block from `createRichTextBlock()` without options: every draft block renders with the base theme text styles. */
export const Default: Story = {
    render: () => {
        const { HtmlRichTextBlock } = createRichTextBlock();

        return (
            <MjmlSection indent>
                <MjmlColumn>
                    <MjmlRaw>
                        <tr>
                            <td>
                                <HtmlRichTextBlock data={exampleBlockData} />
                            </td>
                        </tr>
                    </MjmlRaw>
                </MjmlColumn>
            </MjmlSection>
        );
    },
};

/** Lists render as a table, not as `<ul>` / `<ol>`, so their spacing is consistent across email clients. */
export const ListVariety: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                defaultVariant: "body",
                variants: {
                    body: { fontSize: { default: "16px", mobile: "14px" }, lineHeight: { default: "24px", mobile: "20px" }, bottomSpacing: "16px" },
                },
            },
        });

        const { HtmlRichTextBlock } = createRichTextBlock();

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={listVarietyBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** List spacing comes from `theme.list`, and every token accepts a value per breakpoint. Resize the preview below 420px to see the mobile values. */
export const ListSpacing: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                defaultVariant: "body",
                variants: { body: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "16px" } },
            },
            list: {
                indent: { default: 40, mobile: 8 },
                markerGap: { default: 24, mobile: 4 },
                itemSpacing: { default: 20, mobile: 4 },
            },
        });

        const { HtmlRichTextBlock } = createRichTextBlock();

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={listSpacingBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** The theme's `list.itemSpacing` applies to every list the block renders. A single list departs from it through a rule scoped to its text variant, since the variant is what a list carries. */
export const ListSpacingPerVariant: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                variants: {
                    copyDefault: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "24px" },
                    copyLarge: { fontSize: "20px", lineHeight: "28px", bottomSpacing: "24px" },
                },
            },
            list: { itemSpacing: 8 },
        });

        registerStyles(
            css`
                .perVariantListSpacingSection .richTextBlock__list--variantCopyLarge .richTextBlock__listItem--itemSpacing > td {
                    padding-bottom: 24px !important;
                }
            `,
            { inline: true },
        );

        const { HtmlRichTextBlock } = createRichTextBlock({
            blockTypes: {
                "unordered-list-item": { variant: "copyDefault" },
                "ordered-list-item": { variant: "copyLarge" },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent className="perVariantListSpacingSection">
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={listSpacingBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** A draft block carries one type, so a list in a second paragraph size needs a block type of its own, declaring its kind through `list`. One block instance renders every registered size, and two adjacent list block types render as two lists, the numbered one starting again at `1.`. */
export const ListSizes: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                variants: {
                    copyDefault: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "16px" },
                    copyLarge: { fontSize: "22px", lineHeight: "30px", bottomSpacing: "16px" },
                },
            },
        });

        const { HtmlRichTextBlock } = createRichTextBlock({
            blockTypes: {
                "unordered-list-item": { variant: "copyDefault" },
                "ordered-list-item": { variant: "copyDefault" },
                "unordered-list-item-large": { variant: "copyLarge", list: "unordered" },
                "ordered-list-item-large": { variant: "copyLarge", list: "ordered" },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={listSizesBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** The theme sets `list.unorderedMarker` to `▪` and builds `list.orderedMarker` from the item's index. The second list's scoped theme uses a styled element instead of a character. */
export const ListMarkers: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                defaultVariant: "body",
                variants: { body: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "16px" } },
            },
            list: {
                unorderedMarker: "▪",
                // 65 is the code of "A", so the items are lettered A., B., C.
                orderedMarker: ({ index }) => `${String.fromCharCode(65 + index)}.`,
            },
        });

        const elementMarkerTheme: Theme = {
            ...theme,
            list: { ...theme.list, unorderedMarker: <span style={{ color: "#c0392b", fontWeight: 700 }}>➔</span> },
        };

        const { HtmlRichTextBlock } = createRichTextBlock();

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={listSpacingBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
                <ThemeProvider theme={elementMarkerTheme}>
                    <MjmlSection indent>
                        <MjmlColumn>
                            <MjmlRaw>
                                <tr>
                                    <td>
                                        <HtmlRichTextBlock data={bulletedListBlockData} />
                                    </td>
                                </tr>
                            </MjmlRaw>
                        </MjmlColumn>
                    </MjmlSection>
                </ThemeProvider>
            </MjmlMailRoot>
        );
    },
};

/** Both markers vary by `depth`: the bullets cycle through `▪`, `–`, `·`, and nested numbered items are lettered, each nested list starting again at `A.`. */
export const ListMarkersPerDepth: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const bulletLadder = ["▪", "–", "·"];

        const theme = createTheme({
            text: {
                defaultVariant: "body",
                variants: { body: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "16px" } },
            },
            list: {
                unorderedMarker: ({ depth }) => bulletLadder[depth % bulletLadder.length],
                // 65 is the code of "A", so nested items are lettered ItemA., ItemB., ItemC.
                orderedMarker: ({ index, depth }) => (depth === 0 ? `${index + 1}.` : `Item${String.fromCharCode(65 + index)}.`),
            },
        });

        const { HtmlRichTextBlock } = createRichTextBlock();

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={nestedListBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** Configuring a custom link type via the `linkTypes` option. The built-in `external` resolver is included by default; add entries for any other link types your CMS uses (e.g. `internal`) to render them as anchors. Email links must be absolute URLs, so the resolver prepends the site's base URL. */
export const WithCustomLinkType: Story = {
    render: () => {
        const { HtmlRichTextBlock } = createRichTextBlock({
            linkTypes: {
                internal: (props: { targetPage: { path: string } }) => `https://example.com${props.targetPage.path}`,
            },
        });

        return (
            <MjmlSection indent>
                <MjmlColumn>
                    <MjmlRaw>
                        <tr>
                            <td>
                                <HtmlRichTextBlock data={exampleBlockData} />
                            </td>
                        </tr>
                    </MjmlRaw>
                </MjmlColumn>
            </MjmlSection>
        );
    },
};

/** Draft block types mapped to theme text variants via the factory's `blockTypes` option. */
export const WithVariants: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                variants: {
                    heading1: { fontSize: "32px", fontWeight: 700, lineHeight: "40px", bottomSpacing: "24px" },
                    heading2: { fontSize: "24px", fontWeight: 700, lineHeight: "32px", bottomSpacing: "20px" },
                    body: { fontSize: "16px", lineHeight: "24px" },
                },
            },
        });

        const { HtmlRichTextBlock } = createRichTextBlock({
            blockTypes: {
                "header-one": { variant: "heading1" },
                "header-two": { variant: "heading2" },
                "paragraph-standard": { variant: "body" },
                "unordered-list-item": { variant: "body" },
                "ordered-list-item": { variant: "body" },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlRichTextBlock data={exampleBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/** Rendering a custom inline style via the `inline` option. `HIGHLIGHT` is not a built-in style — the application defines it in its RTE (`customInlineStyles`), and the email decides how it looks. The `inline` option merges over the built-in styles, so any the caller does not override keep their defaults. */
export const WithCustomInlineStyle: Story = {
    render: () => {
        const { HtmlRichTextBlock } = createRichTextBlock({
            inline: {
                HIGHLIGHT: (children, { key }) => (
                    <span key={key} style={{ backgroundColor: "#ff0000", color: "#ffffff" }}>
                        {children}
                    </span>
                ),
            },
        });

        return (
            <MjmlSection indent>
                <MjmlColumn>
                    <MjmlRaw>
                        <tr>
                            <td>
                                <HtmlRichTextBlock data={highlightBlockData} />
                            </td>
                        </tr>
                    </MjmlRaw>
                </MjmlColumn>
            </MjmlSection>
        );
    },
};

/** A second factory call configured for headline-only content, renamed at the consumer (`HtmlHeadlineRichTextBlock`). */
export const RestrictedHeadlineBlock: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                variants: {
                    heading1: { fontSize: "32px", fontWeight: 700, lineHeight: "40px", bottomSpacing: "24px" },
                    heading2: { fontSize: "24px", fontWeight: 700, lineHeight: "32px", bottomSpacing: "20px" },
                    body: { fontSize: "16px", lineHeight: "24px" },
                },
            },
        });

        const { HtmlRichTextBlock: HtmlHeadlineRichTextBlock } = createRichTextBlock({
            blockTypes: {
                "header-one": { variant: "heading1" },
                "header-two": { variant: "heading2" },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <HtmlHeadlineRichTextBlock data={headlinesOnlyBlockData} />
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};
