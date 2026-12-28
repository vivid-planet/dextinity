import clsx from "clsx";
import type { ComponentType, ReactNode } from "react";

import { HtmlInlineLink } from "../../../components/inlineLink/HtmlInlineLink.js";
import type { BlockTextProps, BlockTypeTextProps, TextAlign } from "../BlockText.js";
import type { RichTextInlineRenderer, RichTextLinkHrefResolver } from "../common.js";
import {
    renderBoldText,
    renderItalicText,
    renderStrikethroughText,
    renderSubscriptText,
    renderSuperscriptText,
    renderUnderlineText,
} from "../inlineElements.js";
import { getLinkBlock } from "../linkTypes.js";
import { RichTextList, type RichTextListItem } from "../RichTextList.js";

interface TipTapMark {
    type: string;
    attrs?: Record<string, unknown>;
}

interface TipTapNode {
    type: string;
    attrs?: Record<string, unknown>;
    content?: TipTapNode[];
    marks?: TipTapMark[];
    text?: string;
}

function isTipTapNode(node: unknown): node is TipTapNode {
    return typeof node === "object" && node !== null && "type" in node && typeof node.type === "string";
}

function isTipTapDoc(content: unknown): content is { content: TipTapNode[] } {
    if (typeof content !== "object" || content === null || !("type" in content) || !("content" in content)) {
        return false;
    }

    return content.type === "doc" && Array.isArray(content.content) && content.content.every(isTipTapNode);
}

const builtInMarkRenderers: Record<string, RichTextInlineRenderer> = {
    bold: renderBoldText,
    italic: renderItalicText,
    underline: renderUnderlineText,
    strike: renderStrikethroughText,
    superscript: renderSuperscriptText,
    subscript: renderSubscriptText,
};

const nonBreakingSpace = String.fromCodePoint(0xa0);
const softHyphen = String.fromCodePoint(0xad);

interface RenderContext {
    textBlocks: Record<string, BlockTypeTextProps>;
    textBlockStyles: Record<string, BlockTypeTextProps>;
    linkTypes: Record<string, RichTextLinkHrefResolver>;
    marks: Record<string, RichTextInlineRenderer>;
    inlineStyles: Record<string, RichTextInlineRenderer>;
    blockTextComponent: ComponentType<BlockTextProps>;
    textClassName: string | undefined;
}

function getTextBlockName(node: TipTapNode): string | undefined {
    return typeof node.attrs?.textBlock === "string" ? node.attrs.textBlock : undefined;
}

const textAlignments: readonly unknown[] = ["left", "center", "right", "justify"] satisfies TextAlign[];

function isTextAlign(value: unknown): value is TextAlign {
    return textAlignments.includes(value);
}

function getTextAlign(node: TipTapNode): TextAlign | undefined {
    const textAlign = node.attrs?.textAlign;
    return isTextAlign(textAlign) ? textAlign : undefined;
}

function isListNode(node: TipTapNode): boolean {
    return node.type === "bulletList" || node.type === "orderedList";
}

function isOrderedListNode(node: TipTapNode): boolean {
    return node.type === "orderedList";
}

function getListTextBlockName(listNode: TipTapNode): string {
    return isOrderedListNode(listNode) ? "ordered-list" : "unordered-list";
}

function getListItems(listNode: TipTapNode): TipTapNode[] {
    return (listNode.content ?? []).filter((child) => child.type === "listItem");
}

function getFirstTextBlockStyle(listItem: TipTapNode): unknown {
    return listItem.content?.find((child) => child.type === "textBlock")?.attrs?.textBlockStyle;
}

interface ListItemGroup {
    textBlockStyle: unknown;
    firstItemIndex: number;
    items: TipTapNode[];
}

function groupListItemsByTextBlockStyle(listNode: TipTapNode): ListItemGroup[] {
    const groups: ListItemGroup[] = [];

    for (const [index, item] of getListItems(listNode).entries()) {
        const textBlockStyle = getFirstTextBlockStyle(item);
        const currentGroup = groups.at(-1);
        const hasSameStyleAsPreviousItem = currentGroup !== undefined && currentGroup.textBlockStyle === textBlockStyle;

        if (hasSameStyleAsPreviousItem) {
            currentGroup.items.push(item);
        } else {
            groups.push({ textBlockStyle, firstItemIndex: index, items: [item] });
        }
    }

    return groups;
}

function resolveBlockTypeProps({
    textBlockStyle,
    textBlock,
    context,
}: {
    textBlockStyle: unknown;
    textBlock: string | undefined;
    context: RenderContext;
}): BlockTypeTextProps {
    if (typeof textBlockStyle === "string" && context.textBlockStyles[textBlockStyle] !== undefined) {
        return context.textBlockStyles[textBlockStyle];
    }

    if (textBlock !== undefined && context.textBlocks[textBlock] !== undefined) {
        return context.textBlocks[textBlock];
    }

    return {};
}

function applyMarks({
    children,
    marks,
    path,
    context,
}: {
    children: ReactNode;
    marks: TipTapMark[];
    path: string;
    context: RenderContext;
}): ReactNode {
    return marks.reduce<ReactNode>((markedChildren, mark, index) => {
        const key = `${path}-mark-${String(index)}`;

        if (mark.type === "link") {
            const linkBlock = getLinkBlock(mark.attrs?.data);

            if (linkBlock === undefined) {
                return markedChildren;
            }

            const href = context.linkTypes[linkBlock.type]?.(linkBlock.props);

            if (href === undefined) {
                return markedChildren;
            }

            return (
                <HtmlInlineLink key={key} className="richTextBlock__link" href={href}>
                    {markedChildren}
                </HtmlInlineLink>
            );
        }

        if (mark.type === "inlineStyle") {
            const inlineStyle = mark.attrs?.type;
            const renderInlineStyle = typeof inlineStyle === "string" ? context.inlineStyles[inlineStyle] : undefined;

            return renderInlineStyle ? renderInlineStyle(markedChildren, { key }) : markedChildren;
        }

        const renderMark = context.marks[mark.type];

        return renderMark ? renderMark(markedChildren, { key }) : markedChildren;
    }, children);
}

function renderInlineNodeContent({ node, path, context }: { node: TipTapNode; path: string; context: RenderContext }): ReactNode {
    switch (node.type) {
        case "text":
            return node.text ?? "";
        case "hardBreak":
            return <br key={path} />;
        case "nonBreakingSpace":
            return nonBreakingSpace;
        case "softHyphen":
            return softHyphen;
        case "placeholder":
            return `{{${typeof node.attrs?.name === "string" ? node.attrs.name : ""}}}`;
        default:
            return renderInlineNodes({ nodes: node.content ?? [], path, context });
    }
}

function renderInlineNodes({ nodes, path, context }: { nodes: TipTapNode[]; path: string; context: RenderContext }): ReactNode[] {
    return nodes.map((node, index) => {
        const nodePath = `${path}-${String(index)}`;

        return applyMarks({
            children: renderInlineNodeContent({ node, path: nodePath, context }),
            marks: node.marks ?? [],
            path: nodePath,
            context,
        });
    });
}

function renderListItemContent({ item, path, depth, context }: { item: TipTapNode; path: string; depth: number; context: RenderContext }): ReactNode {
    const content: ReactNode[] = [];
    let hasTextBlockBefore = false;

    for (const [index, child] of (item.content ?? []).entries()) {
        const childPath = `${path}-${String(index)}`;

        if (isListNode(child)) {
            content.push(renderNestedList({ node: child, path: childPath, depth: depth + 1, context }));
            continue;
        }

        if (hasTextBlockBefore) {
            content.push(<br key={`${childPath}-break`} />);
        }

        hasTextBlockBefore = true;
        content.push(...renderInlineNodes({ nodes: child.content ?? [], path: childPath, context }));
    }

    return content;
}

function renderListItem({
    item,
    path,
    depth,
    textStyle,
    context,
}: {
    item: TipTapNode;
    path: string;
    depth: number;
    textStyle?: BlockTypeTextProps;
    context: RenderContext;
}): RichTextListItem {
    return { key: path, content: renderListItemContent({ item, path, depth, context }), textStyle };
}

function renderNestedList({ node, path, depth, context }: { node: TipTapNode; path: string; depth: number; context: RenderContext }): ReactNode {
    const items = getListItems(node).map((item, index) =>
        renderListItem({
            item,
            path: `${path}-${String(index)}`,
            depth,
            textStyle: resolveBlockTypeProps({ textBlockStyle: getFirstTextBlockStyle(item), textBlock: getListTextBlockName(node), context }),
            context,
        }),
    );

    return <RichTextList key={path} ordered={isOrderedListNode(node)} depth={depth} items={items} />;
}

function renderList({ node, path, isLast, context }: { node: TipTapNode; path: string; isLast: boolean; context: RenderContext }): ReactNode[] {
    const BlockText = context.blockTextComponent;
    const ordered = isOrderedListNode(node);
    const groups = groupListItemsByTextBlockStyle(node);

    return groups.map((group, groupIndex) => {
        const groupPath = `${path}-${String(group.firstItemIndex)}`;
        const isLastGroup = groupIndex === groups.length - 1;
        const blockTypeProps = resolveBlockTypeProps({
            textBlockStyle: group.textBlockStyle,
            textBlock: getListTextBlockName(node),
            context,
        });

        return (
            <BlockText
                key={groupPath}
                bottomSpacing={false} // The list holds this space itself — applying it here too would double it.
                {...blockTypeProps}
                className={clsx(blockTypeProps.className, context.textClassName)}
            >
                <RichTextList
                    ordered={ordered}
                    variant={blockTypeProps.variant}
                    bottomSpacing={isLastGroup && !isLast}
                    hasItemSpacingBelowLastItem={!isLastGroup}
                    firstMarkerIndex={group.firstItemIndex}
                    depth={0}
                    items={group.items.map((item, index) => renderListItem({ item, path: `${groupPath}-${String(index)}`, depth: 0, context }))}
                />
            </BlockText>
        );
    });
}

function renderTextBlock({ node, path, isLast, context }: { node: TipTapNode; path: string; isLast: boolean; context: RenderContext }): ReactNode {
    const BlockText = context.blockTextComponent;
    const blockTypeProps = resolveBlockTypeProps({ textBlockStyle: node.attrs?.textBlockStyle, textBlock: getTextBlockName(node), context });

    return (
        <BlockText
            key={path}
            bottomSpacing={!isLast}
            textAlign={getTextAlign(node)}
            {...blockTypeProps}
            className={clsx(blockTypeProps.className, context.textClassName)}
        >
            {renderInlineNodes({ nodes: node.content ?? [], path, context })}
        </BlockText>
    );
}

interface RenderTipTapRichTextContentOptions extends RenderContext {
    tipTapContent: unknown;
}

export function renderTipTapRichTextContent({ tipTapContent, marks, ...contextOptions }: RenderTipTapRichTextContentOptions): ReactNode {
    if (!isTipTapDoc(tipTapContent)) {
        return null;
    }

    const textBlocks = tipTapContent.content.filter((node) => (node.content?.length ?? 0) > 0);

    if (textBlocks.length === 0) {
        return null;
    }

    const context: RenderContext = { ...contextOptions, marks: { ...builtInMarkRenderers, ...marks } };

    return textBlocks.flatMap((node, index) => {
        const path = String(index);
        const isLast = index === textBlocks.length - 1;

        return isListNode(node) ? renderList({ node, path, isLast, context }) : renderTextBlock({ node, path, isLast, context });
    });
}
