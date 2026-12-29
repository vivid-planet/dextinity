import {
    type ClipboardEvent,
    type CSSProperties,
    type FocusEvent,
    type FormEvent,
    type KeyboardEvent,
    type MouseEvent,
    type PointerEvent,
    type ReactNode,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { Icon } from "../../../components/icon/Icon";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { findImage } from "./blockAssets";
import { buttonIcons } from "./callToActionBlock";
import styles from "./cmsPrototype.module.scss";
import { columnTemplate } from "./columnsBlock";
import { groupMedia, hasGroupMedia } from "./contentGroupBlock";
import { pickFields } from "./fieldPrefix";
import { hasStage, heroMediaPrefix } from "./heroBlock";
import { linkKeys, missingLink } from "./linkBlock";
import { MediaBlockPreview } from "./MediaBlockPreview";
import {
    blockLabel,
    type BlockListDefinition,
    blockTypes,
    contentBlocks,
    fixedSpaceHeight,
    headlineSizes,
    inlineTexts,
    type InsertTarget,
    isInvertedInside,
    isOnWebsite,
    type ListAddress,
    mediaItemType,
    mediaPrefix,
    missingContent,
    nearestSpaceSize,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    pageStage,
    type PreviewDevice,
    previewDevices,
    shownBlocks,
    snapFixedSpaceHeight,
    spaceHeight,
    spaceStep,
    spacingScale,
    stageListAddress,
    stageListDefinition,
} from "./pageBlocks";
import { EmptyList, TextPlaceholder } from "./PreviewPlaceholders";
import { cleanRichText, inlineContent, plainText } from "./richText";
import { cellKey, columnSizes, isTableEmpty, readTable, tableRecords } from "./tableBlock";
import { type PreviewDrop, usePreviewDrop } from "./usePreviewDrop";

/** How a change of a space came about: dragging confirms it with a toast, the arrow keys change it step by step without one. */
export type SpaceChangeSource = "drag" | "keyboard";

interface PreviewProps {
    selectedId: string | null;
    hoveredId: string | null;
    device: PreviewDevice;
    /** Leaves out the blocks the website doesn't show. A click still opens a block. */
    isLiveView?: boolean;
    /** Shows spaces as hatched areas and anchors by their name; without, both are left as empty as on the website. */
    showLayoutHighlights?: boolean;
    onSelect: (id: string) => void;
    /** Opens a block in the editor without leaving the preview. */
    onFollow: (id: string) => void;
    onHover: (id: string | null) => void;
    onSpaceChange: (id: string, fields: Record<string, string>, source: SpaceChangeSource) => void;
    blockRef: (id: string) => (element: HTMLElement | null) => void;
    /** Dims every block but the selected one and the blocks around it. */
    isFocusMode?: boolean;
    /** The type dragged from the sidebar: the preview marks where it goes. */
    dragType: PageBlockType | null;
    /** The file dragged from the sidebar: it can also be dropped on a media block, to replace what it shows. */
    dragAsset: LibraryAsset | null;
    onReplaceMedia: (id: string, asset: LibraryAsset) => void;
    onInsert: (address: ListAddress, index: number, list: BlockListDefinition, button: HTMLElement) => void;
    /** Where a block is being inserted: its + stays until the block is chosen. */
    insertTarget: InsertTarget | null;
    onDropType: (address: ListAddress, index: number, list: BlockListDefinition) => void;
    /** Describes a place for the dragged type, e.g. "After “Heading”". */
    getPlace: (target: InsertTarget, type: PageBlockType) => string;
    /** While typing in a text, so saving includes it. */
    onTextInput: (id: string, fieldKey: string, text: string) => void;
    /** After typing in a text. */
    onTextChange: (id: string, fieldKey: string, text: string, previousText: string) => void;
}

interface EditedText {
    id: string;
    fieldKey: string;
    /** The text before editing. */
    startText: string;
}

/** What the preview passes down while rendering: the block being edited in place and the selection's path. */
interface RenderState extends PreviewProps {
    editing: EditedText | null;
    onEditingChange: (editing: EditedText | null) => void;
    /** What dropping the dragged block or image at the pointer does. */
    drop: PreviewDrop | null;
    selectedPathIds: string[];
    isInsideSelected?: boolean;
    /** Where the last block was to be inserted: its + stays until the focus is back on it and has moved on. */
    keptInsertTarget: InsertTarget | null;
    onInsertBlur: () => void;
    /** The aspect ratio of the gallery around the block. */
    galleryAspectRatio?: string;
}

function previewChildren(block: PageBlock, listKey: string, isLiveView = false) {
    const list = blockTypes[block.type].lists?.find(({ key }) => key === listKey);
    return list == null ? [] : shownBlocks(block, list).filter((child) => isOnWebsite(child) || !isLiveView);
}

function spaceValueText(fields: Record<string, string>, height: number, device: PreviewDevice) {
    const deviceLabel = previewDevices.find(({ value }) => value === device)?.label.toLowerCase();
    return fields.mode === "fixed" ? `Fixed, ${height} pixels` : `${spaceStep(fields).label}, ${height} pixels on ${deviceLabel}`;
}

/**
 * A space as the editor shows it: a hatched area, whose bottom edge with its value can be dragged, or moved with the arrow keys, to
 * change its size. Dynamic spaces snap to the size of the scale closest on the previewed device, fixed ones to 4 px.
 */
function SpacePreview({ block, device, onChange }: { block: PageBlock; device: PreviewDevice; onChange: PreviewProps["onSpaceChange"] }) {
    const [draft, setDraft] = useState<Record<string, string> | null>(null);
    const drag = useRef<{ startY: number; startHeight: number; scale: number } | null>(null);
    const hasDragged = useRef(false);
    const fields = draft ?? block.fields;
    const isFixed = fields.mode === "fixed";
    const height = spaceHeight(fields, device);
    const value = isFixed ? `${height} px` : `${spaceStep(fields).label} · ${height} px`;

    function fieldsForHeight(nextHeight: number) {
        return isFixed
            ? { ...block.fields, height: String(snapFixedSpaceHeight(nextHeight)) }
            : { ...block.fields, size: nearestSpaceSize(nextHeight, device) };
    }

    function onPointerDown(event: PointerEvent<HTMLDivElement>) {
        event.stopPropagation();
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        const area = event.currentTarget.parentElement;
        // The preview scales the page down to fit, so a pixel of the pointer is more than a pixel of the page
        const scale = area != null && area.offsetWidth > 0 ? area.getBoundingClientRect().width / area.offsetWidth : 1;
        drag.current = { startY: event.clientY, startHeight: height, scale };
        hasDragged.current = false;
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            const { startY, startHeight, scale } = drag.current;
            if (!hasDragged.current && Math.abs(event.clientY - startY) < 3) {
                return;
            }
            hasDragged.current = true;
            setDraft(fieldsForHeight(startHeight + (event.clientY - startY) / scale));
        }
    }

    function onPointerUp() {
        if (drag.current != null && draft != null) {
            onChange(block.id, draft, "drag");
        }
        drag.current = null;
        setDraft(null);
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const direction = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
        if (direction == null) {
            return;
        }
        event.preventDefault();
        if (isFixed) {
            const change = (event.shiftKey ? 16 : fixedSpaceHeight.step) * direction;
            onChange(block.id, { ...block.fields, height: String(snapFixedSpaceHeight(height + change)) }, "keyboard");
        } else {
            const index = spacingScale.findIndex(({ value }) => value === spaceStep(fields).value);
            const next = spacingScale[Math.min(spacingScale.length - 1, Math.max(0, index + direction))];
            onChange(block.id, { ...block.fields, size: next.value }, "keyboard");
        }
    }

    return (
        <div
            className={styles.previewSpace}
            data-mode={isFixed ? "fixed" : "dynamic"}
            data-dragging={draft != null ? "" : undefined}
            style={{ "--space": `${height}px` } as CSSProperties}
        >
            <div
                role="slider"
                tabIndex={0}
                aria-label={`Height of the space, ${isFixed ? "fixed" : "dynamic"}`}
                aria-orientation="vertical"
                aria-valuemin={isFixed ? fixedSpaceHeight.min : spacingScale[0].heights[device]}
                aria-valuemax={isFixed ? fixedSpaceHeight.max : (spacingScale.at(-1)?.heights[device] ?? height)}
                aria-valuenow={height}
                aria-valuetext={spaceValueText(fields, height, device)}
                className={styles.previewSpaceHandle}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onClick={(event) => {
                    // A click selects the space like a click on the rest of it; only the end of a drag doesn't
                    if (hasDragged.current) {
                        event.stopPropagation();
                    }
                }}
                onKeyDown={onKeyDown}
            >
                <span className={styles.previewSpaceGrip}>
                    <Icon name="move-vertical" />
                    {value}
                </span>
            </div>
        </div>
    );
}

function BlockContent({ block, ...props }: RenderState & { block: PageBlock }): ReactNode {
    const children = (listKey: string) => {
        const list = blockTypes[block.type].lists?.find(({ key }) => key === listKey);
        return list == null ? null : (
            <PreviewBlocks
                {...props}
                address={{ parentId: block.id, listKey }}
                list={list}
                allBlocks={shownBlocks(block, list)}
                blocks={previewChildren(block, listKey, props.isLiveView)}
            />
        );
    };
    const text = (fieldKey: string, as: TextTag, className?: string, attributes?: Record<string, string | undefined>) => (
        <InlineText block={block} fieldKey={fieldKey} as={as} className={className} attributes={attributes} {...props} />
    );
    const isEditingText = (key: string) => props.editing?.id === block.id && props.editing.fieldKey === key;
    /** An empty optional text has no place of its own. */
    const hasText = (key: string) => plainText(block.fields[key]) !== "" || isEditingText(key);
    const prefix = mediaPrefix(block);
    const media = prefix != null ? pickFields(block.fields, prefix) : null;
    const replaceZone = props.dragAsset != null && prefix != null && (
        <div
            className={styles.replaceZone}
            data-over={props.drop != null && "replaceId" in props.drop && props.drop.replaceId === block.id ? "" : undefined}
        >
            <span>{props.dragAsset.kind === "video" ? "Show this video here" : "Show this image here"}</span>
        </div>
    );
    switch (block.type) {
        case "contentGroup":
            return (
                <>
                    {hasGroupMedia(block.fields) && (
                        <div className={styles.previewGroupMedia} aria-hidden>
                            <MediaBlockPreview fields={groupMedia(block.fields)} isBackground />
                            <span style={{ opacity: Number(block.fields.overlay) / 100 }} />
                        </div>
                    )}
                    {children("content")}
                </>
            );
        case "space":
            return <SpacePreview block={block} device={props.device} onChange={props.onSpaceChange} />;
        case "heading": {
            const { eyebrow, htmlTag, size, textAlignment } = block.fields;
            const isEditingEyebrow = props.editing?.id === block.id && props.editing.fieldKey === "eyebrow";
            return (
                <div
                    className={styles.previewHeading}
                    style={{ "--headline-size": `${headlineFontSize(size, props.device)}px` } as CSSProperties}
                    data-align={textAlignment}
                >
                    {(plainText(eyebrow) !== "" || isEditingEyebrow) && text("eyebrow", "p", styles.previewEyebrow)}
                    {text("headline", headlineTag(htmlTag), styles.previewHeadline)}
                </div>
            );
        }
        case "richText":
            return text("text", "div", styles.previewRichText, { "data-align": block.fields.textAlignment });
        case "columns":
            return (
                <div
                    className={styles.previewColumns}
                    data-stacked={props.device === "mobile" ? "" : undefined}
                    style={{ "--columns": columnTemplate(block.fields.layout) } as CSSProperties}
                >
                    {children("columns")}
                </div>
            );
        case "column":
            return children("content");
        case "media":
            return (
                <>
                    {replaceZone}
                    <MediaBlockPreview fields={block.fields} />
                </>
            );
        case "keyFacts":
            return block.lists.facts.length > 0 ? <div className={styles.previewFacts}>{children("facts")}</div> : children("facts");
        case "keyFact": {
            const { icon, fact, label, description } = block.fields;
            const iconSource = findImage(icon)?.src;
            const isEditingKey = (key: string) => props.editing?.id === block.id && props.editing.fieldKey === key;
            const isEmpty = fact === "" && label === "" && description === "";
            // An empty text has no place of its own, except in a new fact
            const isShown = (key: "fact" | "label" | "description") => isEmpty || block.fields[key] !== "" || isEditingKey(key);
            return (
                <>
                    {iconSource != null ? (
                        <img className={styles.previewFactIcon} src={iconSource} alt="" />
                    ) : (
                        isEmpty && !props.isLiveView && <span className={styles.previewFactIcon} data-empty="" aria-hidden />
                    )}
                    {isShown("fact") && text("fact", "span", styles.previewFactNumber)}
                    {isShown("label") && text("label", "strong", styles.previewFactLabel)}
                    {isShown("description") && text("description", "span")}
                </>
            );
        }
        case "callToActionList":
            return (
                <div className={styles.previewButtons} data-align={block.fields.alignment}>
                    {children("callToActions")}
                </div>
            );
        case "callToAction": {
            const { text: buttonText, variant, icon, iconPosition } = block.fields;
            const isEmpty = buttonText.trim() === "" && props.editing?.id !== block.id;
            return (
                <span className={styles.siteButton} data-variant={variant} data-icon-position={iconPosition} data-empty={isEmpty ? "" : undefined}>
                    {icon in buttonIcons && <Icon name={buttonIcons[icon]} />}
                    {text("text", "span")}
                </span>
            );
        }
        case "accordion":
            return <div className={styles.previewAccordion}>{children("items")}</div>;
        case "accordionItem": {
            // The selected item opens, so its content can be seen and edited
            const isOpen = block.fields.openByDefault === "true" || props.selectedPathIds.includes(block.id);
            return (
                <>
                    <div className={styles.previewAccordionHead}>
                        {text("title", headlineTag(block.fields.titleHtmlTag), styles.previewItemTitle)}
                        <Icon name={isOpen ? "minus" : "plus"} />
                    </div>
                    {isOpen && <div className={styles.previewAccordionContent}>{children("content")}</div>}
                </>
            );
        }
        case "mediaGallery":
            return <GalleryPreview {...props} block={block} />;
        case "mediaGalleryItem":
            return (
                <>
                    <div className={styles.previewMediaArea}>
                        {replaceZone}
                        <MediaBlockPreview fields={media ?? {}} aspectRatio={props.galleryAspectRatio} />
                    </div>
                    {hasText("caption") && text("caption", "p", styles.previewCaption)}
                </>
            );
        case "quote": {
            const image = findImage(block.fields.image);
            const isEmpty = !hasText("text") && !hasText("author") && !hasText("role");
            return (
                <figure className={styles.previewQuote}>
                    <span className={styles.quoteMark} aria-hidden>
                        “
                    </span>
                    {text("text", "div", styles.previewQuoteText)}
                    {(image != null || isEmpty || hasText("author") || hasText("role")) && (
                        <figcaption>
                            {image != null && <img src={image.src} alt="" />}
                            <span className={styles.previewQuoteAuthor}>
                                {(isEmpty || hasText("author")) && text("author", "strong")}
                                {(isEmpty || hasText("role")) && text("role", "span")}
                            </span>
                        </figcaption>
                    )}
                </figure>
            );
        }
        case "table":
            return <TablePreview {...props} block={block} />;
        case "teaser":
            return block.lists.items.length > 0 ? (
                <div className={styles.previewTeasers} data-device={props.device}>
                    {children("items")}
                </div>
            ) : (
                children("items")
            );
        case "teaserItem": {
            const isEmpty = !hasText("title") && !hasText("description");
            const link = pickFields(block.fields, "link.");
            const hasLink = missingLink(link) == null;
            return (
                <>
                    <div className={styles.previewMediaArea}>
                        {replaceZone}
                        <MediaBlockPreview fields={media ?? {}} aspectRatio="16x9" />
                    </div>
                    {text("title", headlineTag(block.fields.titleHtmlTag), styles.previewItemTitle)}
                    {(isEmpty || hasText("description")) && text("description", "p", styles.previewTeaserText)}
                    {hasLink && hasText("linkText") && (
                        <span className={styles.previewTeaserLink}>
                            <Icon
                                name={link.activeType === "external" && link[linkKeys.openInNewWindow] === "true" ? "external-link" : "arrow-right"}
                            />
                            {text("linkText", "span")}
                        </span>
                    )}
                </>
            );
        }
        case "billboardTeaser":
        case "stage": {
            if (!hasStage(block.fields)) {
                return null;
            }
            const { htmlTag, size, overlay, alignment = "center", displayMode, activeType } = block.fields;
            return (
                <div className={styles.previewHero} data-mode={block.type === "stage" ? "stage" : displayMode} data-device={props.device}>
                    <div className={styles.previewGroupMedia} aria-hidden>
                        <MediaBlockPreview fields={pickFields(block.fields, heroMediaPrefix)} isBackground />
                        <span style={{ opacity: Number(overlay) / 100 }} />
                    </div>
                    {replaceZone}
                    <div
                        className={styles.previewHeading}
                        data-align={alignment}
                        style={{ "--headline-size": `${headlineFontSize(size, props.device)}px` } as CSSProperties}
                    >
                        {hasText("eyebrow") && text("eyebrow", "p", styles.previewEyebrow)}
                        {(hasText("headline") || !hasText("text")) && text("headline", headlineTag(htmlTag), styles.previewHeadline)}
                        {hasText("text") && text("text", "div", styles.previewRichText)}
                    </div>
                    {block.lists.callToActions.length > 0 && (
                        <div className={styles.previewButtons} data-align={alignment}>
                            {children("callToActions")}
                        </div>
                    )}
                    {activeType === "logoStage" && (
                        <div className={styles.previewLogoArea}>
                            {hasText("logoText") && text("logoText", "p", styles.previewEyebrow)}
                            {block.lists.logos.length > 0 ? <div className={styles.previewLogos}>{children("logos")}</div> : children("logos")}
                        </div>
                    )}
                </div>
            );
        }
        case "logo":
            return (
                <>
                    {replaceZone}
                    <MediaBlockPreview fields={media ?? {}} isBackground />
                </>
            );
        case "anchor":
            return (
                <span className={styles.previewAnchor}>#{block.fields.name === "" ? <TextPlaceholder widths={["56px"]} /> : block.fields.name}</span>
            );
    }
}

function headlineFontSize(size: string, device: PreviewDevice) {
    const fontSize = headlineSizes.find(({ value }) => value === size)?.fontSize ?? 40;
    return device === "mobile" ? 14 + (fontSize - 14) / 2 : fontSize;
}

/** A gallery with one item at a time, as on the website. It follows the selection, so the opened item is the one to see. */
function GalleryPreview({ block, ...props }: RenderState & { block: PageBlock }) {
    const [list] = blockTypes.mediaGallery.lists ?? [];
    const items = previewChildren(block, list.key, props.isLiveView);
    const selectedItemId = items.find(({ id }) => props.selectedPathIds.includes(id))?.id;
    const [shownId, setShownId] = useState(selectedItemId);
    const [followedId, setFollowedId] = useState(selectedItemId);
    if (selectedItemId !== followedId) {
        setFollowedId(selectedItemId);
        setShownId(selectedItemId ?? shownId);
    }
    const index = Math.max(
        0,
        items.findIndex(({ id }) => id === shownId),
    );
    const go = (step: number) => (event: MouseEvent) => {
        event.stopPropagation();
        const { id } = items[(index + step + items.length) % items.length];
        setShownId(id);
        // The open item follows, so the fields never belong to one that isn't shown
        if (selectedItemId != null) {
            props.onFollow(id);
        }
    };
    return (
        <>
            <PreviewBlocks
                {...props}
                galleryAspectRatio={block.fields.aspectRatio}
                address={{ parentId: block.id, listKey: list.key }}
                list={list}
                allBlocks={shownBlocks(block, list)}
                blocks={items.slice(index, index + 1)}
            />
            {items.length > 1 && (
                <div className={styles.previewGalleryControls}>
                    <button type="button" aria-label="Previous item" onClick={go(-1)}>
                        <Icon name="chevron-left" />
                    </button>
                    <span>
                        {index + 1} of {items.length}
                    </span>
                    <button type="button" aria-label="Next item" onClick={go(1)}>
                        <Icon name="chevron-right" />
                    </button>
                </div>
            )}
        </>
    );
}

/** A table, or on small screens what was chosen for them, whose cells can be edited in place. */
function TablePreview({ block, ...props }: RenderState & { block: PageBlock }) {
    const { fields } = block;
    const { columns, rows } = readTable(fields);
    const isEmpty = isTableEmpty(fields);
    const { responsiveBehavior } = fields;
    const cell = (key: string, isRepeated = false) => {
        const isEditing = props.editing?.id === block.id && props.editing.fieldKey === key;
        if (isRepeated) {
            // Only the first one can be edited, as the focus can't be in all of them
            return (
                <div
                    data-text-field={key}
                    className={styles.previewRichText}
                    dangerouslySetInnerHTML={{ __html: cleanRichText(fields[key] ?? "") }}
                />
            );
        }
        // An empty cell is nothing unusual, so only a new table has placeholders
        return !isEmpty && !isEditing && plainText(fields[key]) === "" ? (
            <div data-text-field={key} className={styles.previewEmptyCell} />
        ) : (
            <InlineText {...props} block={block} fieldKey={key} as="div" className={styles.previewRichText} />
        );
    };
    if (props.device === "mobile" && (responsiveBehavior === "listByRow" || responsiveBehavior === "listByColumn")) {
        const records = tableRecords(fields, responsiveBehavior === "listByRow" ? "row" : "column");
        if (records.length > 0) {
            return (
                <div className={styles.previewRecords}>
                    {records.map(({ id, entries }, recordIndex) => (
                        <dl key={id}>
                            {entries.map(({ label, value }) => (
                                <div key={value.key} data-highlighted={value.highlighted ? "" : undefined}>
                                    <dt>{cell(label.key, recordIndex > 0)}</dt>
                                    <dd>{cell(value.key)}</dd>
                                </div>
                            ))}
                        </dl>
                    ))}
                </div>
            );
        }
    }
    const isSqueezed = props.device === "mobile" && responsiveBehavior === "none";
    const widths = columns.map(({ size }) => columnSizes.find(({ value }) => value === size)?.minWidth ?? 150);
    const totalWidth = widths.reduce((sum, width) => sum + width, 0);
    return (
        <div className={styles.previewTable}>
            <table style={{ minInlineSize: isSqueezed ? undefined : totalWidth }}>
                <colgroup>
                    {columns.map(({ id }, index) => (
                        <col key={id} style={{ inlineSize: `${(widths[index] / totalWidth) * 100}%` }} />
                    ))}
                </colgroup>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.id}>
                            {columns.map((column) => (
                                <td key={column.id} data-highlighted={row.highlighted || column.highlighted ? "" : undefined}>
                                    {cell(cellKey(row.id, column.id))}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

type TextTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div" | "strong" | "span";

function headlineTag(htmlTag: string) {
    const tags: TextTag[] = ["h1", "h2", "h3", "h4", "h5", "h6"];
    return tags.find((tag) => tag === htmlTag) ?? "h2";
}

/** The lines that stand in for an empty text, in the shape of a typical one. */
const textPlaceholderWidths: Record<string, string[]> = {
    headline: ["60%"],
    text: ["100%", "94%", "55%"],
    fact: ["50%"],
    label: ["70%"],
    description: ["90%", "60%"],
    title: ["60%"],
    author: ["120px"],
    role: ["80px"],
};

/**
 * A text of a block that a double click edits right in the preview, with its formatting. Escape brings back the text from before.
 */
function InlineText({
    block,
    fieldKey,
    as: Tag,
    className,
    attributes,
    editing,
    onEditingChange,
    onTextInput,
    onTextChange,
    isLiveView,
}: RenderState & { block: PageBlock; fieldKey: string; as: TextTag; className?: string; attributes?: Record<string, string | undefined> }) {
    const wasDiscarded = useRef(false);
    const isEditing = editing?.id === block.id && editing.fieldKey === fieldKey;
    // While typing, the element keeps the text it started with, so React doesn't touch what the user changed in it
    const value = isEditing ? editing.startText : (block.fields[fieldKey] ?? "");
    const definition = inlineTexts(block)?.find(({ key }) => key === fieldKey);
    const richText = definition?.richText;
    const isEmpty = (richText != null ? plainText(value) : value.trim()) === "";
    const html = richText === "blocks" ? cleanRichText(value) : richText === "line" ? inlineContent(value) : null;
    // React sets the content again for every new object
    const content = useMemo(() => (html != null ? { __html: html } : undefined), [html]);
    if (isEmpty && !isEditing && isLiveView) {
        return null;
    }
    const showsPlaceholder = isEmpty && !isEditing;
    // In the form that reading the text returns, so only leaving the text changes nothing
    const startText = richText === "line" && html !== "" ? cleanRichText(`<p>${html}</p>`) : (html ?? value);

    function readText(element: HTMLElement) {
        if (richText == null) {
            return element.innerText.replace(/\n/g, " ").trim();
        }
        return cleanRichText(richText === "line" ? `<p>${inlineContent(element.innerHTML)}</p>` : element.innerHTML);
    }

    const commonProps = {
        // A new element after editing, so React doesn't reconcile against the text the user typed into the DOM
        key: `${isEditing}-${value}`,
        className,
        ...attributes,
        "data-text-field": fieldKey,
        "data-editing": isEditing ? "" : undefined,
        "data-empty": showsPlaceholder ? "" : undefined,
        "data-starting": isEmpty && isEditing ? "" : undefined,
        "data-placeholder": definition?.label,
        contentEditable: isEditing ? (richText != null ? true : ("plaintext-only" as const)) : undefined,
        suppressContentEditableWarning: true,
        ref: (element: HTMLElement | null) => {
            if (isEditing && element != null && document.activeElement !== element) {
                wasDiscarded.current = false;
                element.focus();
                window.getSelection()?.selectAllChildren(element);
            }
        },
        onBlur: (event: FocusEvent<HTMLElement>) => {
            if (!isEditing) {
                return;
            }
            const next = readText(event.currentTarget);
            onEditingChange(null);
            if (wasDiscarded.current || next === startText) {
                onTextInput(block.id, fieldKey, value);
            } else {
                onTextChange(block.id, fieldKey, next, value);
            }
        },
        onPaste: (event: ClipboardEvent<HTMLElement>) => {
            if (isEditing && richText != null) {
                // Formatting from elsewhere, e.g. a font, has no place in the block
                event.preventDefault();
                const pasted = event.clipboardData.getData("text/plain");
                document.execCommand("insertText", false, richText === "line" ? pasted.replace(/\s*\n\s*/g, " ") : pasted);
            }
        },
        onInput: (event: FormEvent<HTMLElement>) => {
            // Browsers leave a line break in an emptied element, which would hide its placeholder
            if (event.currentTarget.innerText.trim() === "" && event.currentTarget.querySelector("li, p + p") == null) {
                event.currentTarget.replaceChildren();
            }
            const next = readText(event.currentTarget);
            onTextInput(block.id, fieldKey, next === startText ? value : next);
        },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (!isEditing) {
                return;
            }
            if (event.key === "Escape") {
                wasDiscarded.current = true;
                event.currentTarget.blur();
            } else if (event.key === "Enter" && richText !== "blocks") {
                event.preventDefault();
                event.currentTarget.blur();
            } else if (event.key.toLowerCase() === "u" && (event.ctrlKey || event.metaKey)) {
                // Underlined text looks like a link, so the blocks don't have it
                event.preventDefault();
            }
        },
    };
    const { key, ...elementProps } = commonProps;
    if (content != null && !showsPlaceholder) {
        return <Tag key={key} {...elementProps} dangerouslySetInnerHTML={content} />;
    }
    return (
        <Tag key={key} {...elementProps}>
            {showsPlaceholder ? (
                <TextPlaceholder widths={block.type === "callToAction" ? ["96px"] : (textPlaceholderWidths[fieldKey] ?? ["60%"])} />
            ) : (
                value
            )}
        </Tag>
    );
}

function isSameList(first: ListAddress, second: ListAddress) {
    return first.parentId === second.parentId && first.listKey === second.listKey;
}

function isTarget(target: InsertTarget | null, address: ListAddress, index: number) {
    return target != null && isSameList(target.address, address) && target.index === index;
}

function PreviewBlocks({
    blocks,
    allBlocks,
    address,
    list,
    ...props
}: RenderState & { blocks: PageBlock[]; allBlocks: PageBlock[]; address: ListAddress; list: BlockListDefinition }) {
    if (allBlocks.length === 0 && !list.isFixed && !props.isLiveView) {
        return <EmptyList label={`Add ${list.itemNoun}`} onAdd={(button) => props.onInsert(address, 0, list, button)} />;
    }
    return blocks.map((block) => (
        <PreviewBlock key={block.id} {...props} block={block} address={address} list={list} index={allBlocks.indexOf(block)} />
    ));
}

function PreviewBlock({
    block,
    address,
    list,
    index,
    ...props
}: RenderState & { block: PageBlock; address: ListAddress; list: BlockListDefinition; index: number }) {
    const isSelected = props.selectedId === block.id;
    const isHovered = props.hoveredId === block.id;
    const missing = block.visible ? missingContent(block) : undefined;
    const isDimmed = props.isFocusMode && props.selectedId != null && !props.isInsideSelected && !props.selectedPathIds.includes(block.id);
    const isInsertTarget = isTarget(props.insertTarget ?? props.keptInsertTarget, address, index + 1);
    const canInsert = (isInsertTarget || (isHovered && props.insertTarget == null)) && !props.isLiveView && !list.isFixed && props.dragType == null;
    return (
        // The preview stands in for the website in an iframe: a click picks the innermost block, the block list is the accessible way
        <div
            ref={props.blockRef(block.id)}
            className={styles.previewBlock}
            data-preview-block={block.id}
            data-type={block.type}
            data-column={block.type === "column" ? index + 1 : undefined}
            data-background={block.type === "contentGroup" ? block.fields.backgroundColor : undefined}
            data-inverted={isInvertedInside(block) ? "" : undefined}
            data-selected={isSelected ? "" : undefined}
            data-hovered={isHovered ? "" : undefined}
            data-hidden={!block.visible ? "" : undefined}
            data-incomplete={missing != null ? "" : undefined}
            data-dimmed={isDimmed ? "" : undefined}
            title={inlineTexts(block) != null && !props.isLiveView ? "Double-click to edit the text" : undefined}
            onClick={(event: MouseEvent) => {
                event.stopPropagation();
                // Links lead nowhere here
                if (event.target instanceof Element && event.target.closest("a") != null) {
                    event.preventDefault();
                }
                props.onSelect(block.id);
            }}
            onDoubleClick={(event: MouseEvent) => {
                const texts = inlineTexts(block);
                if (texts != null && !props.isLiveView && props.editing?.id !== block.id) {
                    event.stopPropagation();
                    const clicked =
                        event.target instanceof Element ? event.target.closest<HTMLElement>("[data-text-field]")?.dataset.textField : undefined;
                    const fieldKey = clicked ?? texts[0].key;
                    props.onEditingChange({ id: block.id, fieldKey, startText: block.fields[fieldKey] ?? "" });
                }
            }}
            onMouseOver={(event: MouseEvent) => {
                event.stopPropagation();
                if (!isHovered) {
                    props.onHover(block.id);
                }
            }}
        >
            {(isSelected || isHovered) && <span className={styles.previewTag}>{blockLabel(block)}</span>}
            {!block.visible && <span className={styles.previewHiddenBadge}>Hidden</span>}
            {missing != null && <span className={styles.previewHiddenBadge}>Not on the website · {missing}</span>}
            <BlockContent {...props} block={block} isInsideSelected={props.isInsideSelected || isSelected} />
            {canInsert && (
                <button
                    type="button"
                    className={styles.previewInsert}
                    aria-label={`Insert into “${list.label}” below`}
                    title={`Insert into “${list.label}” below`}
                    onClick={(event) => {
                        event.stopPropagation();
                        props.onInsert(address, index + 1, list, event.currentTarget);
                    }}
                    onBlur={props.onInsertBlur}
                >
                    +
                </button>
            )}
        </div>
    );
}

/**
 * The page's blocks as the website shows them, with the editor's marks: the hovered and the selected block are outlined, hidden blocks
 * hatched, spaces shown with their size. A click selects the innermost block, which opens its fields in the editor; a double click
 * edits its text in place, and + inserts a block below the hovered one.
 */
export function PageBlockPreview({ blocks, selectedPathIds, ...props }: PreviewProps & { blocks: PageBlock[]; selectedPathIds: string[] }) {
    const [editing, setEditing] = useState<EditedText | null>(null);
    const { insertTarget } = props;
    const [keptInsertTarget, setKeptInsertTarget] = useState(insertTarget);
    const selectedPath = selectedPathIds.join();
    const [keptForPath, setKeptForPath] = useState(selectedPath);
    if (insertTarget != null && insertTarget !== keptInsertTarget) {
        setKeptInsertTarget(insertTarget);
        setKeptForPath(selectedPath);
    } else if (insertTarget == null && keptInsertTarget != null && selectedPath !== keptForPath) {
        // The new block was opened, so the focus isn't given back
        setKeptInsertTarget(null);
    }

    useEffect(() => {
        if (insertTarget != null || keptInsertTarget == null) {
            return;
        }
        // The drawer gives the focus back to the + only once it has faded out
        const timeout = window.setTimeout(() => {
            if (document.activeElement?.classList.contains(styles.previewInsert) !== true) {
                setKeptInsertTarget(null);
            }
        }, 1000);
        return () => window.clearTimeout(timeout);
    }, [insertTarget, keptInsertTarget]);

    const pageRef = useRef<HTMLDivElement>(null);
    const { dragType } = props;
    const stage = pageStage(blocks);
    const pageBlocks = contentBlocks(blocks);
    const drop = usePreviewDrop({
        pageRef,
        blocks,
        dragType,
        dragAsset: props.dragAsset,
        onInsert: ({ address, index, list }) => props.onDropType(address, index, list),
        onReplaceMedia: props.onReplaceMedia,
    });
    const renderState: RenderState = {
        ...props,
        drop,
        editing,
        onEditingChange: setEditing,
        keptInsertTarget,
        onInsertBlur: () => {
            if (insertTarget == null) {
                setKeptInsertTarget(null);
            }
        },
        selectedPathIds,
        isInsideSelected: false,
    };
    return (
        <div
            ref={pageRef}
            className={styles.previewPage}
            data-live={props.isLiveView ? "" : undefined}
            data-highlights={props.showLayoutHighlights ? "" : undefined}
            onMouseLeave={() => props.onHover(null)}
        >
            {stage != null && hasStage(stage.fields) && (isOnWebsite(stage) || !props.isLiveView) && (
                <PreviewBlock {...renderState} block={stage} address={stageListAddress} list={stageListDefinition} index={0} />
            )}
            <PreviewBlocks
                {...renderState}
                address={pageListAddress}
                list={pageListDefinition}
                allBlocks={pageBlocks}
                blocks={pageBlocks.filter((block) => isOnWebsite(block) || !props.isLiveView)}
            />
            {dragType != null && drop != null && "insert" in drop && (
                <div
                    className={styles.dropMark}
                    data-shape={drop.mark.height == null ? "line" : "box"}
                    style={
                        {
                            insetBlockStart: drop.mark.top,
                            insetInlineStart: drop.mark.left,
                            inlineSize: drop.mark.width,
                            blockSize: drop.mark.height,
                            "--_preview-scale": drop.mark.scale,
                        } as CSSProperties
                    }
                >
                    <span>
                        {blockTypes[(props.dragAsset != null ? mediaItemType(drop.insert.list) : undefined) ?? dragType].label}
                        {drop.mark.height != null && ` · ${props.getPlace(drop.insert, dragType)}`}
                    </span>
                </div>
            )}
        </div>
    );
}
