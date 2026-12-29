import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { focalPosition } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import {
    blockLabel,
    type BlockListDefinition,
    blockTypes,
    findImage,
    fixedSpaceHeight,
    inlineTextFields,
    type InsertTarget,
    type ListAddress,
    nearestSpaceSize,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    type PreviewDevice,
    previewDevices,
    shownBlocks,
    snapFixedSpaceHeight,
    spaceHeight,
    spaceStep,
    spacingScale,
} from "./pageBlocks";
import { EmptyList, ImagePlaceholder, TextPlaceholder } from "./PreviewPlaceholders";
import { type PreviewDrop, usePreviewDrop } from "./usePreviewDrop";

const columnTemplates: Record<string, string> = {
    weightedLeft: "2fr 1fr",
    weightedRight: "1fr 2fr",
    sameWidth: "1fr 1fr",
};

/** How a change of a space came about: dragging confirms it with a toast, the arrow keys change it step by step without one. */
export type SpaceChangeSource = "drag" | "keyboard";

interface PreviewProps {
    selectedId: string | null;
    hoveredId: string | null;
    device: PreviewDevice;
    /** Leaves out hidden blocks and the editor's marks, so the page looks as it does live. */
    isLiveView: boolean;
    /** Shows spaces as hatched areas and anchors by their name; without, both are left as empty as on the website. */
    showLayoutHighlights: boolean;
    onSelect: (id: string) => void;
    onHover: (id: string | null) => void;
    onSpaceChange: (id: string, fields: Record<string, string>, source: SpaceChangeSource) => void;
    blockRef: (id: string) => (element: HTMLElement | null) => void;
    /** Dims every block but the selected one and the blocks around it. */
    isFocusMode: boolean;
    /** The type dragged from the sidebar: the preview marks where it goes. */
    dragType: PageBlockType | null;
    /** The image dragged from the sidebar: it can also be dropped on an image block, to replace its image. */
    dragAsset: LibraryAsset | null;
    onReplaceImage: (id: string, asset: LibraryAsset) => void;
    onInsert: (address: ListAddress, index: number, list: BlockListDefinition, button: HTMLElement) => void;
    /** Where a block is being inserted: its + stays until the block is chosen. */
    insertTarget: InsertTarget | null;
    onDropType: (address: ListAddress, index: number, list: BlockListDefinition) => void;
    /** Describes a place for the dragged type, e.g. "After “Heading”". */
    getPlace: (target: InsertTarget, type: PageBlockType) => string;
    onTextChange: (id: string, fieldKey: string, text: string) => void;
}

/** What the preview passes down while rendering: the block being edited in place and the selection's path. */
interface RenderState extends PreviewProps {
    editingId: string | null;
    onEditingChange: (id: string | null) => void;
    /** What dropping the dragged block or image at the pointer does. */
    drop: PreviewDrop | null;
    selectedPathIds: string[];
    isInsideSelected: boolean;
    /** Where the last block was to be inserted: its + stays until the focus is back on it and has moved on. */
    keptInsertTarget: InsertTarget | null;
    onInsertBlur: () => void;
}

function previewChildren(block: PageBlock, listKey: string, isLiveView: boolean) {
    const list = blockTypes[block.type].lists?.find(({ key }) => key === listKey);
    return list == null ? [] : shownBlocks(block, list).filter((child) => child.visible || !isLiveView);
}

function spaceValueText(fields: Record<string, string>, height: number, device: PreviewDevice) {
    const deviceLabel = previewDevices.find(({ value }) => value === device)?.label.toLowerCase();
    return fields.mode === "fixed" ? `Fixed, ${height} pixels` : `${spaceStep(fields).name}, ${height} pixels on ${deviceLabel}`;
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
    const text = (fieldKey: string, as: "h2" | "p" | "strong" | "span", className?: string) => (
        <InlineText block={block} fieldKey={fieldKey} as={as} className={className} {...props} />
    );
    switch (block.type) {
        case "contentGroup":
            return children("content");
        case "space":
            return <SpacePreview block={block} device={props.device} onChange={props.onSpaceChange} />;
        case "heading":
            return (
                <>
                    {block.fields.eyebrow !== "" && <p className={styles.previewEyebrow}>{block.fields.eyebrow}</p>}
                    {text("headline", "h2", styles.previewHeadline)}
                </>
            );
        case "richText":
            return props.editingId === block.id || block.fields.text.trim() === ""
                ? text("text", "p", styles.previewParagraph)
                : block.fields.text
                      .split(/\n{2,}/)
                      .filter((paragraph) => paragraph.trim() !== "")
                      .map((paragraph, index) => (
                          <p key={index} className={styles.previewParagraph}>
                              {paragraph}
                          </p>
                      ));
        case "columns":
            return (
                <div
                    className={styles.previewColumns}
                    style={{ "--columns": block.fields.count === "1" ? "1fr" : (columnTemplates[block.fields.layout] ?? "1fr 1fr") } as CSSProperties}
                >
                    {children("columns")}
                </div>
            );
        case "column":
            return children("content");
        case "image": {
            const image = findImage(block.fields.imageId);
            if (image?.src == null && props.isLiveView) {
                return null;
            }
            return (
                <figure className={styles.previewFigure}>
                    {props.dragAsset != null && (
                        <div
                            className={styles.replaceZone}
                            data-over={props.drop != null && "replaceId" in props.drop && props.drop.replaceId === block.id ? "" : undefined}
                        >
                            <span>{image != null ? "Replace the image" : "Use this image"}</span>
                        </div>
                    )}
                    {image?.src != null ? (
                        <img src={image.src} alt={image.alt ?? ""} style={{ objectPosition: focalPosition(image) }} />
                    ) : (
                        <ImagePlaceholder />
                    )}
                    {block.fields.caption !== "" && <figcaption>{block.fields.caption}</figcaption>}
                </figure>
            );
        }
        case "keyFacts":
            return block.lists.facts.length > 0 ? <div className={styles.previewFacts}>{children("facts")}</div> : children("facts");
        case "keyFact":
            if (props.isLiveView && block.fields.label === "" && block.fields.description === "") {
                return null;
            }
            return (
                <>
                    <span className={styles.previewFactIcon} aria-hidden>
                        ◆
                    </span>
                    {text("label", "strong", styles.previewFactLabel)}
                    <span>
                        {block.fields.description === "" && block.fields.label === "" && !props.isLiveView ? (
                            <TextPlaceholder widths={["90%", "60%"]} />
                        ) : (
                            block.fields.description
                        )}
                    </span>
                </>
            );
        case "callToAction":
            return text("label", "span", styles.siteButton);
        case "anchor":
            return (
                <span className={styles.previewAnchor}>
                    #{block.fields.name === "" && !props.isLiveView ? <TextPlaceholder widths={["56px"]} /> : block.fields.name}
                </span>
            );
    }
}

/** The lines that stand in for an empty text, in the shape of a typical one. */
const textPlaceholderWidths: Partial<Record<PageBlockType, string[]>> = {
    heading: ["60%"],
    richText: ["100%", "94%", "55%"],
    keyFact: ["70%"],
    callToAction: ["96px"],
};

/**
 * A text of a block that a double click edits right in the preview. The change is applied when leaving the text; Escape discards it.
 */
function InlineText({
    block,
    fieldKey,
    as: Tag,
    className,
    editingId,
    onEditingChange,
    onTextChange,
    isLiveView,
}: RenderState & { block: PageBlock; fieldKey: string; as: "h2" | "p" | "strong" | "span"; className?: string }) {
    const value = block.fields[fieldKey] ?? "";
    const isEditing = editingId === block.id && inlineTextFields[block.type] === fieldKey;
    const isMultiline = block.type === "richText";
    const isEmpty = value.trim() === "";
    if (isEmpty && !isEditing && isLiveView) {
        return null;
    }
    return (
        <Tag
            // A new element after editing, so React doesn't reconcile against the text the user typed into the DOM
            key={`${isEditing}-${value}`}
            className={className}
            data-editing={isEditing ? "" : undefined}
            data-empty={isEmpty && !isEditing ? "" : undefined}
            data-starting={isEmpty && isEditing ? "" : undefined}
            data-placeholder={blockTypes[block.type].fields.find(({ key }) => key === fieldKey)?.label}
            contentEditable={isEditing ? "plaintext-only" : undefined}
            suppressContentEditableWarning
            ref={(element: HTMLElement | null) => {
                if (isEditing && element != null && document.activeElement !== element) {
                    element.focus();
                    window.getSelection()?.selectAllChildren(element);
                }
            }}
            onBlur={(event) => {
                if (isEditing) {
                    const next = event.currentTarget.innerText.replace(/\n$/, "");
                    onEditingChange(null);
                    if (next !== value) {
                        onTextChange(block.id, fieldKey, next);
                    }
                }
            }}
            onInput={(event) => {
                // Browsers leave a line break in an emptied element, which would hide its placeholder
                if (event.currentTarget.innerText.trim() === "") {
                    event.currentTarget.replaceChildren();
                }
            }}
            onKeyDown={(event) => {
                if (event.key === "Escape") {
                    event.currentTarget.innerText = value;
                    event.currentTarget.blur();
                } else if (event.key === "Enter" && !isMultiline) {
                    event.preventDefault();
                    event.currentTarget.blur();
                }
            }}
        >
            {isEmpty && !isEditing ? <TextPlaceholder widths={textPlaceholderWidths[block.type] ?? ["60%"]} /> : value}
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
            data-background={block.type === "contentGroup" ? block.fields.background : undefined}
            data-selected={isSelected ? "" : undefined}
            data-hovered={isHovered ? "" : undefined}
            data-hidden={!block.visible ? "" : undefined}
            data-dimmed={isDimmed ? "" : undefined}
            title={inlineTextFields[block.type] != null && !props.isLiveView ? "Double-click to edit the text" : undefined}
            onClick={(event: MouseEvent) => {
                event.stopPropagation();
                props.onSelect(block.id);
            }}
            onDoubleClick={(event: MouseEvent) => {
                if (inlineTextFields[block.type] != null && !props.isLiveView) {
                    event.stopPropagation();
                    props.onEditingChange(block.id);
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
    const [editingId, setEditingId] = useState<string | null>(null);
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
    const drop = usePreviewDrop({
        pageRef,
        blocks,
        dragType,
        dragAsset: props.dragAsset,
        onInsert: ({ address, index, list }) => props.onDropType(address, index, list),
        onReplaceImage: props.onReplaceImage,
    });
    return (
        <div
            ref={pageRef}
            className={styles.previewPage}
            data-live={props.isLiveView ? "" : undefined}
            data-highlights={props.showLayoutHighlights ? "" : undefined}
            onMouseLeave={() => props.onHover(null)}
        >
            <PreviewBlocks
                {...props}
                drop={drop}
                editingId={editingId}
                onEditingChange={setEditingId}
                keptInsertTarget={keptInsertTarget}
                onInsertBlur={() => {
                    if (insertTarget == null) {
                        setKeptInsertTarget(null);
                    }
                }}
                selectedPathIds={selectedPathIds}
                isInsideSelected={false}
                address={pageListAddress}
                list={pageListDefinition}
                allBlocks={blocks}
                blocks={blocks.filter((block) => block.visible || !props.isLiveView)}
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
                        {blockTypes[dragType].label}
                        {drop.mark.height != null && ` · ${props.getPlace(drop.insert, dragType)}`}
                    </span>
                </div>
            )}
        </div>
    );
}
