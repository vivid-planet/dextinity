# RichText Block Rules

Detailed rules for creating and configuring RichText blocks in Dextinity. Load this file when a block contains a rich text field.

---

## Overview

Rich text blocks are created with `createTipTapRichTextBlock`, which exists in `@dextinity/cms-api` and `@dextinity/cms-admin`. The content is stored as TipTap JSON in the block's `tipTapContent` field.

Two usage modes:

1. **Shared project-wide `RichTextBlock`** — defined once in `common/blocks/` and reused wherever full rich text is needed.
2. **Scoped rich text block** — a separate `createTipTapRichTextBlock(...)` call configured for a specific purpose (single-line eyebrow, heading-only field, etc.).

**Every rich text block exists in the API and in the Admin, with the same options and the same name.** The API validates the content against its own options and rejects everything they don't allow. If the two differ, content that looks valid in the editor can't be saved.

**Deprecated:** `createRichTextBlock` is based on Draft.js and will be removed in a future major version. Don't create new blocks with it. If the project's `RichTextBlock` still uses it, tell the user, and don't replace it unasked: replacing it converts existing content and is described in the section "Replace Draft.js with TipTap" of the v10 to v11 migration guide. Until then, the examples in this skill that read or write `tipTapContent` don't apply to that block.

---

## API Side

```ts
// api/src/common/blocks/rich-text.block.ts
import { createTipTapRichTextBlock } from "@dextinity/cms-api";
import { LinkBlock } from "@src/common/blocks/link.block.js";

export const RichTextBlock = createTipTapRichTextBlock({ link: LinkBlock }, "RichText");
```

The second argument is the block's name, or an options object with `name`, `description` and `migrate`. Always pass a name. It must be unique in the project, otherwise generating the block meta throws, and it determines the generated type (`"RichText"` → `RichTextBlockData`).

Use as a child block in composite blocks:

```ts
import { RichTextBlock } from "@src/common/blocks/rich-text.block.js";

class MyBlockData extends BlockData {
    @ChildBlock(RichTextBlock)
    description: BlockDataInterface;
}

class MyBlockInput extends BlockInput {
    @ChildBlockInput(RichTextBlock)
    description: ExtractBlockInput<typeof RichTextBlock>;

    transformToBlockData(): MyBlockData {
        return blockInputToData(MyBlockData, this);
    }
}
```

---

## Admin Side

The Admin factory has no name argument. Override `name` on the block it returns, so that it matches the API:

```tsx
// admin/src/common/blocks/RichTextBlock.tsx
import { createTipTapRichTextBlock } from "@dextinity/cms-admin";
import { FormattedMessage } from "react-intl";

import { LinkBlock } from "./LinkBlock";

export const RichTextBlock = {
    ...createTipTapRichTextBlock({ link: LinkBlock }),
    name: "RichText",
    displayName: <FormattedMessage id="richTextBlock.displayName" defaultMessage="Rich Text" />,
};
```

---

## Options

Set these options to the same values in the API and the Admin:

| Option                                   | Purpose                                                                                                                    |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `bold`, `italic`, `strike`, `sub`, `sup` | Inline formats. Enabled by default, `false` disables one.                                                                  |
| `underline`                              | Underlined text. Disabled by default.                                                                                      |
| `nonBreakingSpace`, `softHyphen`         | Special characters. Enabled by default.                                                                                    |
| `orderedList`, `unorderedList`           | Lists. Enabled by default. Pass `{ styles }` to offer styles for the list items.                                           |
| `link`                                   | The link block. Links are disabled without it.                                                                             |
| `textBlocks`                             | The paragraph and heading types the editor offers. Defaults to `paragraph` and `heading-1` to `heading-6`.                 |
| `defaultTextBlock`                       | Name of the text block new content starts with. Defaults to the first entry of `textBlocks`.                               |
| `inlineStyles`                           | Named styles for a text selection.                                                                                         |
| `textAlign`                              | Text alignment. Disabled by default. Pass an object such as `{ left: true, center: true }` to enable only some alignments. |
| `maxTextBlocks`                          | Maximum number of top-level nodes (paragraphs, headings, lists). Set to `1` for single-line fields.                        |
| `listLevelMax`                           | Maximum number of list levels. `1` allows only flat lists.                                                                 |
| `childBlocks`                            | Blocks that editors can insert into the text, as `{ key: { block, display: "block" \| "inline" } }`.                       |
| `placeholders`                           | Named placeholders that another system replaces, for example in a mail.                                                    |

These options exist in only one layer:

| Option               | Layer | Purpose                                                                       |
| -------------------- | ----- | ----------------------------------------------------------------------------- |
| `minHeight`          | Admin | Minimum height of the editor in pixels. Set to `0` for single-line fields.    |
| `undoRedoButtons`    | Admin | Shows the undo and redo buttons. The keyboard shortcuts work without them.    |
| `contentTranslation` | Admin | Shows the "Translate" button in the toolbar.                                  |
| `indexSearchText`    | API   | Adds the text to the full-text search index. Enabled by default.              |
| `migrateFromDraftJs` | API   | Converts content stored by a `createRichTextBlock` block. Not for new blocks. |

In the Admin, the entries of `textBlocks`, `styles`, `inlineStyles` and `placeholders` additionally need a `label`. A style and an inline style also need an `element`, which renders it in the editor.

---

## Configuration Patterns

### Pattern 1: Shared Full RichTextBlock

Defined once per project in `common/blocks/`, as shown in [API Side](#api-side) and [Admin Side](#admin-side). No further options are needed for a standard full-featured editor.

When projects need text variants, configure them with [text blocks and styles](#text-blocks-and-styles).

### Pattern 2: Single-Line Inline Field

For eyebrows, subtitles, captions — any field that should be a single line of formatted text.

Key settings:

- `maxTextBlocks: 1` — prevents a second paragraph
- `textBlocks` with only a paragraph — removes the headings
- `orderedList: false`, `unorderedList: false` — a list counts as one top-level node, so `maxTextBlocks` alone doesn't prevent it
- `minHeight: 0`, `undoRedoButtons: false` (Admin) — compact editor

```ts
// API
const DescriptionRichTextBlock = createTipTapRichTextBlock(
    {
        link: LinkBlock,
        strike: false,
        orderedList: false,
        unorderedList: false,
        textBlocks: [{ name: "paragraph", tag: "p" }],
        maxTextBlocks: 1,
    },
    "DescriptionRichText",
);
```

```tsx
// Admin
const DescriptionRichTextBlock = {
    ...createTipTapRichTextBlock({
        link: LinkBlock,
        strike: false,
        orderedList: false,
        unorderedList: false,
        textBlocks: [{ name: "paragraph", tag: "p", label: <FormattedMessage id="descriptionRichTextBlock.paragraph" defaultMessage="Paragraph" /> }],
        maxTextBlocks: 1,
        undoRedoButtons: false,
        minHeight: 0,
    }),
    name: "DescriptionRichText",
};
```

### Pattern 3: Heading-Only Field

For single-line heading/title fields where the user selects a heading level from a dropdown.

Key settings:

- `textBlocks` with only headings — the select offers nothing else. This also disables lists, because a list item contains a paragraph. Enabling a list explicitly throws an error.
- `defaultTextBlock` — the heading level new content starts with
- `maxTextBlocks: 1` + `minHeight: 0` — single compact line

**Check existing rich text blocks in the project** to see how heading levels are named and labelled, and match that convention.

```ts
// API
const HeadlineRichTextBlock = createTipTapRichTextBlock(
    {
        strike: false,
        textBlocks: [
            { name: "heading-1", tag: "h1" },
            { name: "heading-2", tag: "h2" },
            { name: "heading-3", tag: "h3" },
        ],
        defaultTextBlock: "heading-2",
        maxTextBlocks: 1,
    },
    "HeadlineRichText",
);
```

```tsx
// Admin
const HeadlineRichTextBlock = {
    ...createTipTapRichTextBlock({
        strike: false,
        textBlocks: [
            { name: "heading-1", tag: "h1", label: <FormattedMessage id="headlineRichTextBlock.heading1" defaultMessage="Heading 1" /> },
            { name: "heading-2", tag: "h2", label: <FormattedMessage id="headlineRichTextBlock.heading2" defaultMessage="Heading 2" /> },
            { name: "heading-3", tag: "h3", label: <FormattedMessage id="headlineRichTextBlock.heading3" defaultMessage="Heading 3" /> },
        ],
        defaultTextBlock: "heading-2",
        maxTextBlocks: 1,
        undoRedoButtons: false,
        minHeight: 0,
    }),
    name: "HeadlineRichText",
};
```

### Pattern 4: Limited Feature Set

When the full editor is too powerful for the context but multiline content is still needed, disable features and reduce `textBlocks`.

```ts
// API
const BaseRichTextBlock = createTipTapRichTextBlock(
    {
        link: ExternalLinkBlock,
        strike: false,
        sub: false,
        sup: false,
        orderedList: false,
        unorderedList: false,
        textBlocks: [
            { name: "paragraph", tag: "p" },
            { name: "heading-2", tag: "h2" },
            { name: "heading-3", tag: "h3" },
        ],
    },
    "BaseRichText",
);
```

In the Admin, use the same options, add a `label` to each text block, and set the name to `"BaseRichText"`.

---

## Text Blocks and Styles

A **text block** is a paragraph or heading type. Its `name` is stored in the content, its `tag` (`p` or `h1` to `h6`) decides the semantics. Several text blocks may have the same `tag`, for example `display` and `heading-1`.

A **style** is a variant of a text block, for example a small paragraph. The editor offers the styles in a second select.

> **Note:** `"paragraph300"` and `"paragraph200"` below are **examples only**. The names of text blocks and styles are project-defined. Always check the project's `RichTextBlock` definition to see which ones are in use.

```ts
// API
export const RichTextBlock = createTipTapRichTextBlock(
    {
        link: LinkBlock,
        textBlocks: [
            {
                name: "paragraph",
                tag: "p",
                styles: [{ name: "paragraph300" }, { name: "paragraph200" }],
                defaultStyle: "paragraph300",
            },
            { name: "heading-1", tag: "h1" },
            { name: "heading-2", tag: "h2" },
        ],
    },
    "RichText",
);
```

```tsx
// Admin
export const RichTextBlock = {
    ...createTipTapRichTextBlock({
        link: LinkBlock,
        textBlocks: [
            {
                name: "paragraph",
                tag: "p",
                label: <FormattedMessage id="richTextBlock.paragraph" defaultMessage="Paragraph" />,
                styles: [
                    {
                        name: "paragraph300",
                        label: <FormattedMessage id="richTextBlock.paragraph300" defaultMessage="Paragraph Standard" />,
                        element: (props, tag) => <Typography component={tag} variant="body1" {...props} />,
                    },
                    {
                        name: "paragraph200",
                        label: <FormattedMessage id="richTextBlock.paragraph200" defaultMessage="Paragraph Small" />,
                        element: (props, tag) => <Typography component={tag} variant="body2" {...props} />,
                    },
                ],
                defaultStyle: "paragraph300",
            },
            { name: "heading-1", tag: "h1", label: <FormattedMessage id="richTextBlock.heading1" defaultMessage="Heading 1" /> },
            { name: "heading-2", tag: "h2", label: <FormattedMessage id="richTextBlock.heading2" defaultMessage="Heading 2" /> },
        ],
    }),
    name: "RichText",
    displayName: <FormattedMessage id="richTextBlock.displayName" defaultMessage="Rich Text" />,
};
```

- Without a `defaultStyle`, the styling select also offers "Default", and the content may have no style.
- Setting `textBlocks` replaces the default text blocks. List every heading that should stay available.
- To offer styles for list items, pass `{ styles, defaultStyle }` to `orderedList` and `unorderedList`.
- A text block that needs a different look in the editor but no choice takes an `element` instead of `styles` (Admin only).
- Removing or renaming a text block, a style or an inline style makes stored content that uses it invalid. Write a [migration](migration.md) for it. The same applies to disabling a feature or lowering a limit.

When the field renders into an email, the mail block needs a matching entry for each style. See "Tip-Tap Content" on the "Blocks" page of the `@dextinity/mail-react` Storybook. The `dextinity-mail-react` skill explains how to read it.

---

## Naming Conventions

**Shared RichTextBlock:**

- API: `api/src/common/blocks/rich-text.block.ts`
- Admin: `admin/src/common/blocks/RichTextBlock.tsx`
- Site: `site/src/common/blocks/RichTextBlock.tsx`
- Export name: `RichTextBlock`
- Block name: `"RichText"`

**Scoped rich text block:** name descriptively as `{Purpose}RichTextBlock` (e.g., `EyebrowRichTextBlock`, `HeadlineRichTextBlock`, `DescriptionRichTextBlock`), with the block name `"{Purpose}RichText"`.

- Used by one composite block: define it as a non-exported `const` in the composite's API file and in its Admin file.
- Used by several composite blocks: define it once in `common/blocks/` and import it. Two definitions with the same block name throw an error.

```tsx
// Inside admin/src/documents/pages/blocks/TeaserItemBlock.tsx

const DescriptionRichTextBlock = {
    ...createTipTapRichTextBlock({
        // Same options as in teaser-item.block.ts, see Pattern 2
    }),
    name: "DescriptionRichText",
};

export const TeaserItemBlock = createCompositeBlock({
    name: "TeaserItem",
    displayName: <FormattedMessage id="teaserItemBlock.displayName" defaultMessage="Teaser Item" />,
    blocks: {
        description: {
            block: DescriptionRichTextBlock,
            title: <FormattedMessage id="teaserItemBlock.description" defaultMessage="Description" />,
        },
    },
});
```

---

## Site Side

There is no site factory. Render the content with `renderTipTapRichText`:

```tsx
// site/src/common/blocks/RichTextBlock.tsx
import {
    hasTipTapRichTextContent,
    PreviewSkeleton,
    type PropsWithData,
    renderTipTapRichText,
    type TipTapMarkHandler,
    type TipTapNodeHandler,
    withPreview,
} from "@dextinity/site-nextjs";
import { type LinkBlockData, type RichTextBlockData } from "@src/blocks.generated";

import { Typography, type TypographyVariant } from "../components/Typography";
import { LinkBlock } from "./LinkBlock";

const typographyPropsByTextBlock: Record<string, { as: "p" | "h1" | "h2"; variant?: TypographyVariant }> = {
    paragraph: { as: "p" },
    "heading-1": { as: "h1", variant: "headline600" },
    "heading-2": { as: "h2", variant: "headline500" },
};

const nodeMapping: Record<string, TipTapNodeHandler> = {
    textBlock: ({ node, parent, children }) => {
        const { as, variant } = typographyPropsByTextBlock[node.attrs?.textBlock as string] ?? typographyPropsByTextBlock.paragraph;
        const isListItem = parent?.type === "listItem";
        return (
            <Typography
                as={isListItem ? "span" : as}
                variant={variant ?? (node.attrs?.textBlockStyle as TypographyVariant | null) ?? undefined}
                bottomSpacing={!isListItem}
            >
                {children}
            </Typography>
        );
    },
};

const markMapping: Record<string, TipTapMarkHandler> = {
    link: ({ mark, children }) => {
        const linkData = mark.attrs?.data as LinkBlockData | undefined;
        return linkData ? <LinkBlock data={linkData}>{children}</LinkBlock> : <>{children}</>;
    },
};

export const RichTextBlock = withPreview(
    ({ data: { tipTapContent } }: PropsWithData<RichTextBlockData>) => (
        <PreviewSkeleton title="RichText" type="rows" hasContent={hasTipTapRichTextContent(tipTapContent)}>
            {renderTipTapRichText({ content: tipTapContent, nodeMapping, markMapping })}
        </PreviewSkeleton>
    ),
    { label: "Rich Text" },
);
```

`Typography` and its variants are project-specific.

`renderTipTapRichText` renders these without a handler: lists, line breaks, special characters, the inline formats, and text blocks named `heading-1` to `heading-6` as `<h1>` to `<h6>`. It renders every other text block as `<p>`. Add handlers for the rest:

| Configured in API and Admin                                                 | Needs                                                                                                |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `link`                                                                      | `link` in `markMapping`. The link block's data is in `mark.attrs.data`.                              |
| Styles, or a text block with a heading tag that isn't named `heading-1`–`6` | `textBlock` in `nodeMapping`. Read `node.attrs.textBlock` and `node.attrs.textBlockStyle`.           |
| `textAlign`                                                                 | Nothing, unless there is a `textBlock` handler. It has to apply `node.attrs.textAlign`.              |
| `inlineStyles`                                                              | `inlineStyle` in `markMapping`. The style's name is in `mark.attrs.type`.                            |
| `childBlocks`                                                               | `cmsBlock` and `cmsInlineBlock` in `nodeMapping`. Read `node.attrs.blockType` and `node.attrs.data`. |
| `placeholders`                                                              | `placeholder` in `nodeMapping`. The placeholder's name is in `node.attrs.name`.                      |

Use `hasTipTapRichTextContent` to conditionally render. It takes the content, not the block data:

```tsx
{
    hasTipTapRichTextContent(description.tipTapContent) && <RichTextBlock data={description} />;
}
```

Do **not** wrap `RichTextBlock` in a `Typography` component — the block already defines its own typography through its `nodeMapping`; wrapping produces conflicting styles.

To render a **single-line field** inside an element of the surrounding block, call `renderTipTapRichText` directly with a `textBlock` handler that adds no element:

```tsx
const inlineNodeMapping: Record<string, TipTapNodeHandler> = {
    textBlock: ({ children }) => <>{children}</>,
};

<Typography variant="paragraph200">{renderTipTapRichText({ content: description.tipTapContent, nodeMapping: inlineNodeMapping })}</Typography>;
```

If the field allows links, also pass a `markMapping` with a `link` handler.

---

## Decision Guide

| Scenario                                                      | Use Shared | Create Scoped              |
| ------------------------------------------------------------- | ---------- | -------------------------- |
| General content area with full formatting                     | Yes        | No                         |
| Short description or subtitle (single-line, basic formatting) | No         | Yes — single-line pattern  |
| Heading with level dropdown                                   | No         | Yes — heading-only pattern |
| Eyebrow text                                                  | No         | Yes — single-line pattern  |
| Email campaign with different link block                      | No         | Yes — different link block |
| Content area with fewer features than default                 | No         | Yes — limited feature set  |

**Rule of thumb:** if the field needs `maxTextBlocks`, other features, other `textBlocks`, or a different `link` block — create a scoped rich text block in the API and the Admin.

---

## Common Pitfalls

1. **Configuring only the Admin block** — the API block needs the same options, otherwise it rejects content the editor produces.
2. **Omitting the name** — all unnamed blocks are called `"TipTapRichText"`, and generating the block meta throws as soon as there are two.
3. **Forgetting to override `name` in the Admin** — it no longer matches the API name.
4. **Limiting a field with `maxTextBlocks: 1` but leaving lists enabled** — the editor can still create a list with many items.
5. **Omitting `link`** — editors cannot add links. There is no default link block.
6. **Forgetting `minHeight: 0`** with `maxTextBlocks: 1` — the editor is unnecessarily tall for a single-line field.
7. **Adding links, styles, inline styles or child blocks without a handler in the site** — they render as plain, unstyled text or not at all.
8. **Wrapping `RichTextBlock` in `Typography` on the site** — produces double-wrapped, incorrectly styled output.
