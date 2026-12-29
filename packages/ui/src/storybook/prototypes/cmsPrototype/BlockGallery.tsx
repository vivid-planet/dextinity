import { type DragEvent, type KeyboardEvent, type PropsWithChildren, type RefObject, useEffect, useRef, useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { findNeighbor } from "./findNeighbor";
import { blockTypes, groupBlockTypes, matchBlockTypes, type PageBlockType, toggleFavoriteType } from "./pageBlocks";
import type { EditorPreferences } from "./useEditorPreferences";

/** The data type of a dragged block type, so the preview and the block lists accept only drags from the sidebar. */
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
            {type === "media" && (
                <span className={styles.sketchImage}>
                    <Icon name="play" />
                </span>
            )}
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
            {type === "mediaGallery" && (
                <span className={styles.sketchImage}>
                    <Icon name="images" />
                </span>
            )}
            {type === "accordion" &&
                [1, 2, 3].map((item) => (
                    <span key={item} className={styles.sketchItem}>
                        <span className={styles.sketchLine} data-size="short" />
                        <Icon name="plus" />
                    </span>
                ))}
            {type === "quote" && (
                <span className={styles.sketchQuote}>
                    <span className={styles.quoteMark}>“</span>
                    <span className={styles.sketchLine} />
                    <span className={styles.sketchLine} data-size="short" />
                </span>
            )}
            {type === "table" && (
                <span className={styles.sketchTable}>
                    {Array.from({ length: 9 }, (_, index) => (
                        <span key={index} data-head={index < 3 ? "" : undefined} />
                    ))}
                </span>
            )}
            {type === "teaser" && (
                <span className={styles.sketchColumns} data-count="3">
                    {[1, 2, 3].map((item) => (
                        <span key={item} className={styles.sketchTeaser}>
                            <span className={styles.sketchImage} />
                            <span className={styles.sketchLine} data-size="short" />
                        </span>
                    ))}
                </span>
            )}
            {type === "billboardTeaser" && (
                <span className={styles.sketchImage} data-has-text="">
                    <span className={styles.sketchLine} data-size="title" />
                    <span className={styles.sketchButton} />
                </span>
            )}
            {type === "callToActionList" && <span className={styles.sketchButton} />}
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
    /** `sidebar` fits the narrow sidebar, where blocks can be dragged to their place. */
    placement: "drawer" | "sidebar";
    searchRef?: RefObject<HTMLInputElement | null>;
    /** Where a click adds the type, e.g. "After “Heading”". */
    getPlace?: (type: PageBlockType) => string | undefined;
    /** Called while a type is dragged, to show where it can be dropped. Without it, blocks can't be dragged. */
    onDragTypeChange?: (type: PageBlockType | null) => void;
}

/**
 * All blocks to add, each once and in the same groups in both views: as tiles with a sketch, or as a list with a description. From the
 * search, Enter adds the first result and the arrow keys go to the blocks.
 */
export function BlockGallery({
    types,
    preferences,
    onPreferencesChange,
    onSelect,
    placement,
    searchRef,
    getPlace,
    onDragTypeChange,
    children,
}: PropsWithChildren<BlockGalleryProps>) {
    const [query, setQuery] = useState("");
    const rootRef = useRef<HTMLDivElement>(null);
    const toggledType = useRef<PageBlockType | null>(null);

    useEffect(() => {
        // The star moved to another group with its block, which would lose the focus
        if (toggledType.current != null) {
            rootRef.current?.querySelector<HTMLElement>(`[data-favorite-type="${toggledType.current}"]`)?.focus({ preventScroll: true });
            toggledType.current = null;
        }
    }, [preferences.favoriteTypes]);

    const isSearching = query.trim() !== "";
    const matches = matchBlockTypes(types, query);
    const firstResult = isSearching ? matches[0] : undefined;
    const groups = isSearching
        ? [{ title: matches.length === 1 ? "1 block" : `${matches.length} blocks`, types: matches }]
        : groupBlockTypes(types, preferences.favoriteTypes);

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
            } else if (key === "Enter" && firstResult != null) {
                event.preventDefault();
                onSelect(firstResult);
                setQuery("");
            }
        } else if (buttons.includes(target) && key.startsWith("Arrow")) {
            event.preventDefault();
            const neighbor = findNeighbor(buttons, target, key) ?? (key === "ArrowUp" ? search : undefined);
            neighbor?.focus();
        }
    }

    return (
        <div ref={rootRef} className={styles.gallery} data-placement={placement} onKeyDown={onKeyDown}>
            <div className={styles.galleryTools}>
                <Input
                    type="search"
                    aria-label="Search blocks"
                    placeholder={placement === "sidebar" ? "Search" : "Search blocks"}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    startAdornment={<Icon name="search" />}
                    ref={searchRef}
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
            {groups
                .filter((group) => group.types.length > 0)
                .map((group) => (
                    <section key={group.title} className={styles.gallerySection} aria-label={group.title}>
                        <h3 className={styles.galleryHeading}>{group.title}</h3>
                        <ul className={styles.galleryItems} data-view={preferences.galleryView}>
                            {group.types.map((type) => (
                                <GalleryItem
                                    key={type}
                                    type={type}
                                    view={preferences.galleryView}
                                    place={getPlace?.(type)}
                                    isFirstResult={type === firstResult}
                                    isFavorite={preferences.favoriteTypes.includes(type)}
                                    onToggleFavorite={() => {
                                        toggledType.current = type;
                                        onPreferencesChange({ favoriteTypes: toggleFavoriteType(preferences.favoriteTypes, type) });
                                    }}
                                    onSelect={() => onSelect(type)}
                                    onDragTypeChange={onDragTypeChange}
                                />
                            ))}
                        </ul>
                    </section>
                ))}
            {isSearching && matches.length === 0 && <p className={styles.galleryEmpty}>No block matches “{query.trim()}”.</p>}
        </div>
    );
}

function GalleryItem({
    type,
    view,
    place,
    isFirstResult = false,
    isFavorite = false,
    onToggleFavorite,
    onSelect,
    onDragTypeChange,
}: {
    type: PageBlockType;
    view: EditorPreferences["galleryView"];
    place?: string;
    /** Whether Enter in the search adds this block. */
    isFirstResult?: boolean;
    isFavorite?: boolean;
    onToggleFavorite: () => void;
    onSelect: () => void;
    onDragTypeChange?: (type: PageBlockType | null) => void;
}) {
    const { label, description } = blockTypes[type];
    const hint = [view === "grid" ? description : undefined, place].filter(Boolean).join(" · ");
    const button = (
        <button
            type="button"
            className={styles.galleryButton}
            data-gallery-item
            data-active={isFirstResult ? "" : undefined}
            draggable={onDragTypeChange != null}
            onDragStart={(event: DragEvent<HTMLButtonElement>) => {
                event.dataTransfer.setData(blockTypeDragFormat, type);
                event.dataTransfer.effectAllowed = "copy";
                onDragTypeChange?.(type);
            }}
            onDragEnd={() => onDragTypeChange?.(null)}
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
            {hint !== "" ? <Tooltip content={hint}>{button}</Tooltip> : button}
            <Tooltip content={isFavorite ? "Remove from favorites" : "Add to favorites"}>
                <IconButton
                    variant="text"
                    color="secondary"
                    size="small"
                    className={styles.favoriteButton}
                    data-favorite-type={type}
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
