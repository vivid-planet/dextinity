import { type DragEvent, type KeyboardEvent, type PropsWithChildren, useRef, useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { blockCategories, blockTypes, matchBlockTypes, type PageBlockType } from "./pageBlocks";
import type { EditorPreferences } from "./useEditorPreferences";

/** The data type of a dragged block type, so the preview accepts only drags from the gallery. */
export const blockTypeDragFormat = "application/x-dextinity-block-type";

/**
 * A sketch of what a block looks like on the page, so a type can be recognized before it is added.
 */
function BlockTypeSketch({ type }: { type: PageBlockType }) {
    return (
        <span className={styles.sketch} data-type={type} aria-hidden>
            {type === "heading" && (
                <>
                    <span className={styles.sketchLine} data-size="eyebrow" />
                    <span className={styles.sketchLine} data-size="title" />
                </>
            )}
            {type === "richText" && (
                <>
                    <span className={styles.sketchLine} />
                    <span className={styles.sketchLine} />
                    <span className={styles.sketchLine} data-size="short" />
                </>
            )}
            {type === "columns" && (
                <span className={styles.sketchColumns}>
                    <span className={styles.sketchBox} />
                    <span className={styles.sketchBox} />
                </span>
            )}
            {type === "image" && <span className={styles.sketchImage} />}
            {type === "keyFacts" && (
                <span className={styles.sketchColumns} data-count="3">
                    {[1, 2, 3].map((fact) => (
                        <span key={fact} className={styles.sketchFact}>
                            <span className={styles.sketchDot} />
                            <span className={styles.sketchLine} data-size="short" />
                        </span>
                    ))}
                </span>
            )}
            {type === "callToAction" && <span className={styles.sketchButton} />}
            {type === "anchor" && <span className={styles.sketchAnchor}>#</span>}
            {type === "space" && <span className={styles.sketchSpace} />}
            {type === "contentGroup" && (
                <span className={styles.sketchGroup}>
                    <span className={styles.sketchLine} data-size="title" />
                    <span className={styles.sketchLine} />
                </span>
            )}
        </span>
    );
}

interface BlockGalleryProps {
    types: PageBlockType[];
    preferences: EditorPreferences;
    onPreferencesChange: (change: Partial<EditorPreferences>) => void;
    onSelect: (type: PageBlockType) => void;
    /** Called while a type is dragged from the gallery, to show where it can be dropped in the preview. */
    onDragTypeChange: (type: PageBlockType | null) => void;
}

/** The button the arrow key goes to: the next one in reading direction, or the closest one in the row above or below. */
function findNeighbor(buttons: HTMLElement[], current: HTMLElement, key: string) {
    const index = buttons.indexOf(current);
    if (key === "ArrowLeft" || key === "ArrowRight") {
        return buttons[index + (key === "ArrowRight" ? 1 : -1)];
    }
    const from = current.getBoundingClientRect();
    const rows = buttons
        .map((button) => ({ button, box: button.getBoundingClientRect() }))
        .filter(({ box }) => (key === "ArrowDown" ? box.top >= from.bottom : box.bottom <= from.top))
        .map(({ button, box }) => ({ button, rowDistance: Math.abs(box.top - from.top), distance: Math.abs(box.left - from.left) }))
        .sort((first, second) => first.rowDistance - second.rowDistance || first.distance - second.distance);
    return rows[0]?.button;
}

/**
 * All blocks to add, each once: as tiles with a sketch, the favorites first, or as a list by category with a description. A block can be
 * clicked, or dragged to its place in the preview. From the search, Enter adds the first result and the arrow keys go to the blocks.
 */
export function BlockGallery({
    types,
    preferences,
    onPreferencesChange,
    onSelect,
    onDragTypeChange,
    children,
}: PropsWithChildren<BlockGalleryProps>) {
    const [query, setQuery] = useState("");
    const rootRef = useRef<HTMLDivElement>(null);
    const isSearching = query.trim() !== "";
    const matches = matchBlockTypes(types, query);
    const favorites = preferences.favoriteTypes.filter((type) => types.includes(type));
    const others = types.filter((type) => !favorites.includes(type));
    const sections = isSearching
        ? [{ title: matches.length === 1 ? "1 block" : `${matches.length} blocks`, types: matches }]
        : preferences.galleryView === "grid"
          ? [
                { title: "Favorites", types: favorites },
                { title: favorites.length > 0 ? "More blocks" : "All blocks", types: others },
            ]
          : [
                ...blockCategories.map(({ value, label }) => ({
                    title: label,
                    types: types.filter((type) => blockTypes[type].category === value),
                })),
                { title: "Other", types: types.filter((type) => !blockCategories.some(({ value }) => blockTypes[type].category === value)) },
            ];

    function toggleFavorite(type: PageBlockType) {
        onPreferencesChange({
            favoriteTypes: favorites.includes(type)
                ? preferences.favoriteTypes.filter((favorite) => favorite !== type)
                : [...preferences.favoriteTypes, type],
        });
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const { target, key } = event;
        if (!(target instanceof HTMLElement) || event.nativeEvent.isComposing) {
            return;
        }
        const buttons = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-gallery-item]") ?? [])];
        const search = rootRef.current?.querySelector<HTMLElement>("input[type='search']");
        if (target === search) {
            if (key === "ArrowDown" && buttons.length > 0) {
                event.preventDefault();
                buttons[0].focus();
            } else if (key === "Enter" && isSearching && matches.length > 0) {
                event.preventDefault();
                onSelect(matches[0]);
            }
        } else if (buttons.includes(target) && key.startsWith("Arrow")) {
            event.preventDefault();
            const neighbor = findNeighbor(buttons, target, key) ?? (key === "ArrowUp" ? search : undefined);
            neighbor?.focus();
        }
    }

    return (
        <div ref={rootRef} className={styles.gallery} onKeyDown={onKeyDown}>
            <div className={styles.galleryTools}>
                <Input
                    type="search"
                    aria-label="Search blocks"
                    placeholder="Search blocks"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    startAdornment={<Icon name="search" />}
                    autoFocus
                />
                <SegmentedControl
                    size="small"
                    aria-label="View"
                    value={preferences.galleryView}
                    onChange={(galleryView) => onPreferencesChange({ galleryView })}
                    options={[
                        { value: "grid", icon: <Icon name="grid" />, "aria-label": "Tiles" },
                        { value: "list", icon: <Icon name="list" />, "aria-label": "List with descriptions" },
                    ]}
                />
            </div>
            {!isSearching && children}
            {sections.map(
                ({ title, types: sectionTypes }) =>
                    sectionTypes.length > 0 && (
                        <section key={title} className={styles.gallerySection} aria-label={title}>
                            <h3 className={styles.galleryHeading}>{title}</h3>
                            <ul className={styles.galleryItems} data-view={preferences.galleryView}>
                                {sectionTypes.map((type) => (
                                    <GalleryItem
                                        key={type}
                                        type={type}
                                        view={preferences.galleryView}
                                        isFirstResult={isSearching && type === matches[0]}
                                        isFavorite={favorites.includes(type)}
                                        onToggleFavorite={() => toggleFavorite(type)}
                                        onSelect={() => onSelect(type)}
                                        onDragTypeChange={onDragTypeChange}
                                    />
                                ))}
                            </ul>
                        </section>
                    ),
            )}
            {isSearching && matches.length === 0 ? (
                <p className={styles.galleryEmpty}>No block matches “{query.trim()}”.</p>
            ) : (
                <p className={styles.dragHint}>Tip: drag a block to its place in the preview.</p>
            )}
        </div>
    );
}

function GalleryItem({
    type,
    view,
    isFirstResult,
    isFavorite,
    onToggleFavorite,
    onSelect,
    onDragTypeChange,
}: {
    type: PageBlockType;
    view: EditorPreferences["galleryView"];
    /** Whether Enter in the search adds this block. */
    isFirstResult: boolean;
    isFavorite: boolean;
    onToggleFavorite: () => void;
    onSelect: () => void;
    onDragTypeChange: (type: PageBlockType | null) => void;
}) {
    const { label, description } = blockTypes[type];
    const button = (
        <button
            type="button"
            className={styles.galleryButton}
            data-gallery-item
            data-active={isFirstResult ? "" : undefined}
            draggable
            onDragStart={(event: DragEvent<HTMLButtonElement>) => {
                event.dataTransfer.setData(blockTypeDragFormat, type);
                event.dataTransfer.effectAllowed = "copy";
                onDragTypeChange(type);
            }}
            onDragEnd={() => onDragTypeChange(null)}
            onClick={onSelect}
        >
            <BlockTypeSketch type={type} />
            <span className={styles.galleryText}>
                <span className={styles.galleryLabel}>{label}</span>
                {view === "list" && <span className={styles.galleryDescription}>{description}</span>}
            </span>
        </button>
    );

    return (
        <li className={styles.galleryItem}>
            {view === "grid" ? <Tooltip content={description}>{button}</Tooltip> : button}
            <Tooltip content={isFavorite ? "Remove from favorites" : "Add to favorites"}>
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    className={styles.favoriteButton}
                    aria-label={`${label} is a favorite`}
                    aria-pressed={isFavorite}
                    onClick={onToggleFavorite}
                >
                    <Icon name={isFavorite ? "star-fill" : "star-add"} />
                </IconButton>
            </Tooltip>
        </li>
    );
}
