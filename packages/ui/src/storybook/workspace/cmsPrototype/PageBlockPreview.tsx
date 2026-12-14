import type { CSSProperties, MouseEvent, ReactNode } from "react";

import styles from "./cmsPrototype.module.scss";
import { blockLabel, blockTypes, findImage, type PageBlock, shownBlocks } from "./pageBlocks";

const spaceHeights: Record<string, number> = {
    "Dynamic 300": 12,
    "Dynamic 400": 20,
    "Dynamic 500": 28,
    "Dynamic 600": 36,
    "Dynamic 800": 52,
};

const columnTemplates: Record<string, string> = {
    weightedLeft: "2fr 1fr",
    weightedRight: "1fr 2fr",
    sameWidth: "1fr 1fr",
};

interface PreviewProps {
    selectedId: string | null;
    onSelect: (id: string) => void;
    blockRef: (id: string) => (element: HTMLElement | null) => void;
}

function visibleChildren(block: PageBlock, listKey: string) {
    const list = blockTypes[block.type].lists?.find(({ key }) => key === listKey);
    return list == null ? [] : shownBlocks(block, list).filter((child) => child.visible);
}

function BlockContent({ block, ...props }: PreviewProps & { block: PageBlock }): ReactNode {
    const children = (listKey: string) => <PreviewBlocks blocks={visibleChildren(block, listKey)} {...props} />;
    switch (block.type) {
        case "contentGroup":
            return children("content");
        case "space":
            return <div className={styles.previewSpace} style={{ "--space": `${spaceHeights[block.fields.size] ?? 20}px` } as CSSProperties} />;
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
                .map((paragraph) => (
                    <p key={paragraph} className={styles.previewParagraph}>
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
    return (
        // The preview stands in for the website in an iframe: a click picks the innermost block, the block list is the accessible way
        <div
            ref={props.blockRef(block.id)}
            className={styles.previewBlock}
            data-type={block.type}
            data-background={block.type === "contentGroup" ? block.fields.background : undefined}
            data-selected={isSelected ? "" : undefined}
            onClick={(event: MouseEvent) => {
                event.stopPropagation();
                props.onSelect(block.id);
            }}
        >
            {isSelected && <span className={styles.previewTag}>{blockLabel(block)}</span>}
            <BlockContent block={block} {...props} />
        </div>
    );
}

/**
 * The page's blocks as the website shows them. A click selects the innermost block, which opens its fields in the editor.
 */
export function PageBlockPreview({ blocks, ...props }: PreviewProps & { blocks: PageBlock[] }) {
    return (
        <div className={styles.previewPage}>
            <PreviewBlocks blocks={blocks.filter((block) => block.visible)} {...props} />
        </div>
    );
}
