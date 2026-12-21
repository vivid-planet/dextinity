import type { CSSProperties } from "react";

import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import styles from "./cmsPrototype.module.scss";
import { blockLabel, blockSearchText, blockTitle, blockTypes, getOwnErrors, type OutlineEntry, type PageBlock } from "./pageBlocks";

export type BlockFinderFilter = "outline" | "hidden" | "errors" | "changed";

export function hasOwnError({ block, ancestors }: OutlineEntry) {
    if (!block.visible || ancestors.some((ancestor) => !ancestor.visible)) {
        return false;
    }
    const { fields, lists } = getOwnErrors(block);
    return Object.keys(fields).length > 0 || Object.keys(lists).length > 0;
}

interface BlockFinderProps {
    entries: OutlineEntry[];
    changedIds: Set<string>;
    query: string;
    onQueryChange: (query: string) => void;
    filter: BlockFinderFilter | null;
    onFilterChange: (filter: BlockFinderFilter | null) => void;
    hoveredId: string | null;
    onHover: (id: string | null) => void;
    onOpen: (id: string) => void;
}

/** Whether the finder shows its results in place of the open level. */
export function isFinding({ query, filter }: Pick<BlockFinderProps, "query" | "filter">) {
    return query.trim() !== "" || filter != null;
}

/**
 * Finds blocks on every level at once: by text, or as the hidden, invalid, or changed ones, or all of them as an outline. Each result
 * names the blocks it is in, and opens where it is, so nesting never hides a block.
 */
export function BlockFinder({ entries, changedIds, query, onQueryChange, filter, onFilterChange, hoveredId, onHover, onOpen }: BlockFinderProps) {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filters: Record<BlockFinderFilter, (entry: OutlineEntry) => boolean> = {
        outline: () => true,
        hidden: ({ block }) => !block.visible,
        errors: hasOwnError,
        changed: ({ block }) => changedIds.has(block.id),
    };
    const count = (key: BlockFinderFilter) => entries.filter(filters[key]).length;
    const results = entries.filter(
        (entry) => (filter == null || filters[filter](entry)) && words.every((word) => blockSearchText(entry.block).includes(word)),
    );
    const isOutline = words.length === 0 && filter === "outline";
    const toggle = (key: BlockFinderFilter) => onFilterChange(filter === key ? null : key);

    return (
        <div className={styles.blockFinder}>
            <FilterBar
                searchValue={query}
                onSearchChange={onQueryChange}
                labels={{ searchPlaceholder: "Find blocks on all levels" }}
                resultCount={isFinding({ query, filter }) ? results.length : undefined}
            >
                <FilterChip selected={filter === "outline"} onClick={() => toggle("outline")}>
                    Outline
                </FilterChip>
                <FilterChip selected={filter === "hidden"} count={count("hidden")} onClick={() => toggle("hidden")}>
                    Hidden
                </FilterChip>
                <FilterChip selected={filter === "errors"} count={count("errors")} onClick={() => toggle("errors")}>
                    Errors
                </FilterChip>
                <FilterChip selected={filter === "changed"} count={count("changed")} onClick={() => toggle("changed")}>
                    Changed
                </FilterChip>
            </FilterBar>
            {isFinding({ query, filter }) &&
                (results.length > 0 ? (
                    <ul className={styles.finderResults} aria-label="Found blocks" onMouseLeave={() => onHover(null)}>
                        {results.map((entry) => (
                            <FinderResult
                                key={entry.block.id}
                                entry={entry}
                                indent={isOutline ? entry.ancestors.length : 0}
                                isChanged={changedIds.has(entry.block.id)}
                                isInvalid={hasOwnError(entry)}
                                isHovered={hoveredId === entry.block.id}
                                onHover={onHover}
                                onOpen={onOpen}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className={styles.insertionHint}>No block matches. Try fewer words or another filter.</p>
                ))}
        </div>
    );
}

function FinderResult({
    entry: { block, ancestors },
    indent,
    isChanged,
    isInvalid,
    isHovered,
    onHover,
    onOpen,
}: {
    entry: OutlineEntry;
    indent: number;
    isChanged: boolean;
    isInvalid: boolean;
    isHovered: boolean;
    onHover: (id: string | null) => void;
    onOpen: (id: string) => void;
}) {
    const isHiddenByParent = ancestors.some((ancestor: PageBlock) => !ancestor.visible);
    return (
        <li style={{ "--indent": indent } as CSSProperties}>
            <button
                type="button"
                className={styles.finderResult}
                data-hovered={isHovered ? "" : undefined}
                data-hidden={!block.visible || isHiddenByParent ? "" : undefined}
                onMouseEnter={() => onHover(block.id)}
                onFocus={() => onHover(block.id)}
                onClick={() => onOpen(block.id)}
            >
                <span className={styles.finderResultIcon}>{blockTypes[block.type].icon}</span>
                <span className={styles.finderResultText}>
                    <strong>{blockTitle(block)}</strong>
                    <span>
                        {indent > 0 || ancestors.length === 0
                            ? blockLabel(block)
                            : ["Page", ...ancestors.map(blockLabel), blockLabel(block)].join(" › ")}
                    </span>
                </span>
                {!block.visible && <span className={styles.finderTag}>Hidden</span>}
                {isInvalid && (
                    <span className={styles.finderTag} data-tone="error">
                        Error
                    </span>
                )}
                {isChanged && <span className={styles.changedDot} aria-label="Changed" />}
            </button>
        </li>
    );
}
