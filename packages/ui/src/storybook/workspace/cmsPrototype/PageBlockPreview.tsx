import { type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

import styles from "./cmsPrototype.module.scss";
import {
    blockLabel,
    blockTypes,
    findImage,
    fixedSpaceHeight,
    nearestSpaceSize,
    type PageBlock,
    type PreviewDevice,
    previewDevices,
    shownBlocks,
    snapFixedSpaceHeight,
    spaceHeight,
    spaceStep,
    spacingScale,
} from "./pageBlocks";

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
    onSelect: (id: string) => void;
    onHover: (id: string | null) => void;
    onSpaceChange: (id: string, fields: Record<string, string>, source: SpaceChangeSource) => void;
    blockRef: (id: string) => (element: HTMLElement | null) => void;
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
 * A space as the editor shows it: a hatched area with its value, whose bottom edge can be dragged, or moved with the arrow keys, to
 * change its size. Dynamic spaces snap to the size of the scale closest on the previewed device, fixed ones to 4 px.
 */
function SpacePreview({ block, device, onChange }: { block: PageBlock; device: PreviewDevice; onChange: PreviewProps["onSpaceChange"] }) {
    const [draft, setDraft] = useState<Record<string, string> | null>(null);
    const drag = useRef<{ startY: number; startHeight: number; scale: number } | null>(null);
    const fields = draft ?? block.fields;
    const isFixed = fields.mode === "fixed";
    const height = spaceHeight(fields, device);
    const pill = isFixed ? `${height} px` : `${spaceStep(fields).label} · ${height} px`;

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
        setDraft(block.fields);
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            const { startY, startHeight, scale } = drag.current;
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
            <span className={styles.previewSpacePill}>{pill}</span>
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
                onClick={(event) => event.stopPropagation()}
                onKeyDown={onKeyDown}
            />
        </div>
    );
}

function BlockContent({ block, ...props }: PreviewProps & { block: PageBlock }): ReactNode {
    const children = (listKey: string) => <PreviewBlocks blocks={previewChildren(block, listKey, props.isLiveView)} {...props} />;
    switch (block.type) {
        case "contentGroup":
            return children("content");
        case "space":
            return <SpacePreview block={block} device={props.device} onChange={props.onSpaceChange} />;
        case "heading":
            return (
                <>
                    {block.fields.eyebrow !== "" && <p className={styles.previewEyebrow}>{block.fields.eyebrow}</p>}
                    <h2 className={styles.previewHeadline}>{block.fields.headline}</h2>
                </>
            );
        case "richText":
            return block.fields.text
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
            return (
                <figure className={styles.previewFigure}>
                    {image?.src != null ? <img src={image.src} alt={image.alt ?? ""} /> : <div className={styles.previewImagePlaceholder} />}
                    {block.fields.caption !== "" && <figcaption>{block.fields.caption}</figcaption>}
                </figure>
            );
        }
        case "keyFacts":
            return <div className={styles.previewFacts}>{children("facts")}</div>;
        case "keyFact":
            return (
                <>
                    <span className={styles.previewFactIcon} aria-hidden>
                        ◆
                    </span>
                    <strong className={styles.previewFactLabel}>{block.fields.label}</strong>
                    <span>{block.fields.description}</span>
                </>
            );
        case "callToAction":
            return <span className={styles.siteButton}>{block.fields.label}</span>;
        case "anchor":
            return <span className={styles.previewAnchor}>#{block.fields.name}</span>;
    }
}

function PreviewBlocks({ blocks, ...props }: PreviewProps & { blocks: PageBlock[] }) {
    return blocks.map((block) => <PreviewBlock key={block.id} block={block} {...props} />);
}

function PreviewBlock({ block, ...props }: PreviewProps & { block: PageBlock }) {
    const isSelected = props.selectedId === block.id;
    const isHovered = props.hoveredId === block.id;
    return (
        // The preview stands in for the website in an iframe: a click picks the innermost block, the block list is the accessible way
        <div
            ref={props.blockRef(block.id)}
            className={styles.previewBlock}
            data-type={block.type}
            data-background={block.type === "contentGroup" ? block.fields.background : undefined}
            data-selected={isSelected ? "" : undefined}
            data-hovered={isHovered ? "" : undefined}
            data-hidden={!block.visible ? "" : undefined}
            onClick={(event: MouseEvent) => {
                event.stopPropagation();
                props.onSelect(block.id);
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
            <BlockContent block={block} {...props} />
        </div>
    );
}

/**
 * The page's blocks as the website shows them, with the editor's marks: the hovered and the selected block are outlined, hidden blocks
 * hatched, spaces shown with their size. A click selects the innermost block, which opens its fields in the editor.
 */
export function PageBlockPreview({ blocks, ...props }: PreviewProps & { blocks: PageBlock[] }) {
    return (
        <div className={styles.previewPage} data-live={props.isLiveView ? "" : undefined} onMouseLeave={() => props.onHover(null)}>
            <PreviewBlocks blocks={blocks.filter((block) => block.visible || !props.isLiveView)} {...props} />
        </div>
    );
}
