import { type DragEvent, Fragment, type PropsWithChildren, useState } from "react";

import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { blockCategories, blockTypes, type PageBlockType } from "./pageBlocks";
import type { BlockSnippet, EditorPreferences } from "./useEditorPreferences";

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
    /** Snippets whose blocks fit into the list. */
    snippets: BlockSnippet[];
    onInsertSnippet: (snippet: BlockSnippet) => void;
    onDeleteSnippet: (snippet: BlockSnippet) => void;
    /** Called while a type is dragged from the gallery, to show where it can be dropped in the preview. */
    onDragTypeChange: (type: PageBlockType | null) => void;
}

function startDrag(event: DragEvent<HTMLButtonElement>, type: PageBlockType, onDragTypeChange: (type: PageBlockType | null) => void) {
    event.dataTransfer.setData(blockTypeDragFormat, type);
    event.dataTransfer.effectAllowed = "copy";
    onDragTypeChange(type);
}

/**
 * The blocks to add, as cards with a sketch of each: the latest types the user added and their favorites first, then by category. Each card can be
 * clicked, or dragged to its place in the preview.
 */
export function BlockGallery({
    types,
    preferences,
    onPreferencesChange,
    onSelect,
    snippets,
    onInsertSnippet,
    onDeleteSnippet,
    onDragTypeChange,
    children,
}: PropsWithChildren<BlockGalleryProps>) {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState<string | null>(null);
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = types.filter((type) => {
        const { label, description, keywords = [], category: typeCategory } = blockTypes[type];
        const text = [label, description, ...keywords].join(" ").toLowerCase();
        return (category == null || typeCategory === category) && words.every((word) => text.includes(word));
    });
    const isBrowsing = words.length === 0 && category == null;
    const favorites = preferences.favoriteTypes.filter((type) => types.includes(type));
    const latest = preferences.recentTypes.filter((type) => types.includes(type)).slice(0, 4);
    const categories = blockCategories.filter(({ value }) => types.some((type) => blockTypes[type].category === value));
    const isGrid = preferences.galleryView === "grid";

    function toggleFavorite(type: PageBlockType) {
        onPreferencesChange({
            favoriteTypes: favorites.includes(type)
                ? preferences.favoriteTypes.filter((favorite) => favorite !== type)
                : [...preferences.favoriteTypes, type],
        });
    }

    const section = (title: string, sectionTypes: PageBlockType[]) =>
        sectionTypes.length > 0 && (
            <section className={styles.gallerySection} aria-label={title}>
                <h3 className={styles.galleryHeading}>{title}</h3>
                <ul className={styles.galleryItems} data-view={preferences.galleryView}>
                    {sectionTypes.map((type) => (
                        <GalleryCard
                            key={type}
                            type={type}
                            isFavorite={favorites.includes(type)}
                            onToggleFavorite={() => toggleFavorite(type)}
                            onSelect={() => onSelect(type)}
                            onDragTypeChange={onDragTypeChange}
                        />
                    ))}
                </ul>
            </section>
        );

    return (
        <div className={styles.gallery}>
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
                        { value: "grid", icon: <Icon name="grid" />, "aria-label": "Cards with preview" },
                        { value: "list", icon: <Icon name="list" />, "aria-label": "Compact list" },
                    ]}
                />
            </div>
            {categories.length > 1 && (
                <div className={styles.galleryCategories} role="group" aria-label="Categories">
                    <FilterChip selected={category == null} onClick={() => setCategory(null)}>
                        All
                    </FilterChip>
                    {categories.map(({ value, label }) => (
                        <FilterChip key={value} selected={category === value} onClick={() => setCategory(category === value ? null : value)}>
                            {label}
                        </FilterChip>
                    ))}
                </div>
            )}
            {isBrowsing && latest.length > 0 && (
                <section className={styles.gallerySection} aria-label="Latest blocks">
                    <h3 className={styles.galleryHeading}>Latest blocks</h3>
                    <ul className={styles.latestBlocks}>
                        {latest.map((type) => (
                            <li key={type}>
                                <button
                                    type="button"
                                    className={styles.latestBlock}
                                    draggable
                                    onDragStart={(event) => startDrag(event, type, onDragTypeChange)}
                                    onDragEnd={() => onDragTypeChange(null)}
                                    onClick={() => onSelect(type)}
                                >
                                    {blockTypes[type].icon}
                                    {blockTypes[type].label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {children}
            {isBrowsing && snippets.length > 0 && (
                <section className={styles.gallerySection} aria-label="My snippets">
                    <h3 className={styles.galleryHeading}>My snippets</h3>
                    <ul className={styles.snippetList}>
                        {snippets.map((snippet) => (
                            <li key={snippet.id} className={styles.snippet}>
                                <button type="button" className={styles.snippetButton} onClick={() => onInsertSnippet(snippet)}>
                                    <Icon name="save" />
                                    <span className={styles.snippetText}>
                                        <strong>{snippet.name}</strong>
                                        <span>
                                            {snippet.blocks.length === 1
                                                ? blockTypes[snippet.blocks[0].type].label
                                                : `${snippet.blocks.length} blocks`}
                                        </span>
                                    </span>
                                </button>
                                <Tooltip content="Delete snippet">
                                    <IconButton
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        aria-label={`Delete snippet “${snippet.name}”`}
                                        onClick={() => onDeleteSnippet(snippet)}
                                    >
                                        <Icon name="trash" />
                                    </IconButton>
                                </Tooltip>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {isBrowsing ? (
                <>
                    {section("Favorites", favorites)}
                    {categories.map(({ value, label }) => (
                        <Fragment key={value}>
                            {section(
                                label,
                                types.filter((type) => blockTypes[type].category === value),
                            )}
                        </Fragment>
                    ))}
                    {section(
                        "Other",
                        types.filter((type) => !categories.some(({ value }) => blockTypes[type].category === value)),
                    )}
                </>
            ) : matches.length > 0 ? (
                section(words.length > 0 ? "Results" : (categories.find(({ value }) => value === category)?.label ?? "Blocks"), matches)
            ) : (
                <p className={styles.insertionHint}>No block matches your search.</p>
            )}
            {isGrid && <p className={styles.insertionHint}>Tip: drag a card to its place in the preview.</p>}
        </div>
    );
}

function GalleryCard({
    type,
    isFavorite,
    onToggleFavorite,
    onSelect,
    onDragTypeChange,
}: {
    type: PageBlockType;
    isFavorite: boolean;
    onToggleFavorite: () => void;
    onSelect: () => void;
    onDragTypeChange: (type: PageBlockType | null) => void;
}) {
    const { label, description, icon } = blockTypes[type];

    return (
        <li className={styles.galleryCard}>
            <button
                type="button"
                className={styles.galleryCardButton}
                draggable
                onDragStart={(event) => startDrag(event, type, onDragTypeChange)}
                onDragEnd={() => onDragTypeChange(null)}
                onClick={onSelect}
            >
                <BlockTypeSketch type={type} />
                <span className={styles.galleryCardText}>
                    <span className={styles.galleryCardTitle}>
                        <span className={styles.galleryCardIcon}>{icon}</span>
                        {label}
                    </span>
                    <span className={styles.galleryCardDescription}>{description}</span>
                </span>
            </button>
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
