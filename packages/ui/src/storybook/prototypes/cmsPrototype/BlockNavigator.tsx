import { type CSSProperties, Fragment, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Breadcrumbs } from "../../../components/breadcrumbs/Breadcrumbs";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { blockLabel, blockSearchText, blockTitle, blockTypes, getOwnErrors, missingContent, type OutlineEntry, type PageBlock } from "./pageBlocks";

/** The blocks the finder is limited to. */
export type FinderScope = "hidden" | "incomplete" | "errors" | "changed";

function isHidden({ block, ancestors }: OutlineEntry) {
    return !block.visible || ancestors.some((ancestor) => !ancestor.visible);
}

/** Whether the website leaves the block out because something is missing. */
function isIncomplete(entry: OutlineEntry) {
    return !isHidden(entry) && missingContent(entry.block) != null;
}

/** Whether a live block has an error in its own fields; the errors of hidden blocks don't keep the page from being saved. */
function hasOwnError(entry: OutlineEntry) {
    return !isHidden(entry) && Object.keys(getOwnErrors(entry.block)).length > 0;
}

const scopes: { value: FinderScope; label: string; icon: ReactNode }[] = [
    { value: "hidden", label: "Hidden blocks", icon: <Icon name="eye-off" /> },
    { value: "incomplete", label: "Unfinished, not on the website", icon: <Icon name="pencil-line" /> },
    { value: "errors", label: "Blocks with errors", icon: <span className={styles.navigatorErrorDot} /> },
    { value: "changed", label: "Changed since saving", icon: <span className={styles.changedDot} /> },
];

type ScopeCounts = Record<FinderScope, number>;

function scopeFilters(changedIds: Set<string>): Record<FinderScope, (entry: OutlineEntry) => boolean> {
    return {
        hidden: ({ block }) => !block.visible,
        incomplete: isIncomplete,
        errors: hasOwnError,
        changed: ({ block }) => changedIds.has(block.id),
    };
}

function countScopes({ entries, changedIds, showErrors }: Pick<BlockNavigatorProps, "entries" | "changedIds" | "showErrors">): ScopeCounts {
    const inScope = scopeFilters(changedIds);
    return {
        hidden: entries.filter(inScope.hidden).length,
        incomplete: entries.filter(inScope.incomplete).length,
        errors: showErrors ? entries.filter(inScope.errors).length : 0,
        changed: entries.filter(inScope.changed).length,
    };
}

type NavigatorOption = { kind: "scope"; scope: FinderScope; count: number } | { kind: "block"; entry: OutlineEntry; indent: number };

function isEditableTarget(target: EventTarget | null) {
    return target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select, [role='textbox']") != null);
}

/** The text with the searched words marked. */
function highlight(text: string, words: string[]): ReactNode {
    if (words.length === 0) {
        return text;
    }
    const pattern = new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return text.split(pattern).map((part, index) => (index % 2 === 1 ? <mark key={index}>{part}</mark> : part));
}

/** A mark at the end of a block's row, with its meaning for screen readers. */
function NavigatorMark({ icon, label }: { icon: ReactNode; label: string }) {
    return (
        <>
            {icon}
            <span className={styles.visuallyHidden}>{label}</span>
        </>
    );
}

/** Opens the finder with `/`, also from the other tabs, where the `BlockNavigator` isn't rendered. */
export function useFinderShortcut(onOpen: () => void) {
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            const isShortcut = event.key === "/" && !isEditableTarget(event.target);
            if (isShortcut && document.querySelector("[role='dialog'], [role='menu']") == null) {
                event.preventDefault();
                onOpen();
            }
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    });
}

interface BlockNavigatorProps {
    entries: OutlineEntry[];
    changedIds: Set<string>;
    /** Whether the blocks' errors are shown, i.e. after saving was tried. */
    showErrors?: boolean;
    /** The open block and the blocks it is in below the root, outermost first; empty on the root's level. */
    openPath: PageBlock[];
    /** Where the open block's path starts: the page, or the stage with its own blocks. */
    root: { label: string; id: string | null };
    onOpen: (id: string | null) => void;
    onHover: (id: string | null) => void;
    /** Whether the finder is open, e.g. from `BlockNavigatorTools`. */
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    /** The blocks the finder is limited to, `null` for all. */
    scope: FinderScope | null;
    onScopeChange: (scope: FinderScope | null) => void;
}

/**
 * The row above the blocks that tells where the editor is, and the finder that jumps to any block. The finder opens with `/` or from
 * `BlockNavigatorTools` and lists the whole page as an outline. It offers the hidden, unfinished, invalid, and changed blocks only when there are
 * any. Typing finds blocks on all levels; each result names the blocks it is in, and the arrow keys and Enter open it.
 */
export function BlockNavigator({
    entries,
    changedIds,
    showErrors,
    openPath,
    root,
    onOpen,
    onHover,
    isOpen,
    onOpenChange,
    scope,
    onScopeChange,
}: BlockNavigatorProps) {
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const openerRef = useRef<HTMLElement | null>(null);
    const listId = useId();
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const inScope = scopeFilters(changedIds);
    const counts = countScopes({ entries, changedIds, showErrors });
    const isBrowsing = words.length === 0 && scope == null;
    const found = entries.filter(
        (entry) => (scope == null || inScope[scope](entry)) && words.every((word) => blockSearchText(entry.block).includes(word)),
    );
    const options: NavigatorOption[] = isBrowsing
        ? [
              ...scopes.filter(({ value }) => counts[value] > 0).map(({ value }) => ({ kind: "scope" as const, scope: value, count: counts[value] })),
              ...entries.map((entry) => ({ kind: "block" as const, entry, indent: entry.ancestors.length })),
          ]
        : found.map((entry) => ({ kind: "block" as const, entry, indent: 0 }));
    const firstBlockIndex = options.findIndex((option) => option.kind === "block");
    const active = options[Math.min(activeIndex, options.length - 1)];
    const optionId = (index: number) => `${listId}-${index}`;

    useEffect(() => {
        if (isOpen) {
            setActiveIndex(0);
            openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            inputRef.current?.focus();
        }
    }, [isOpen]);

    function close() {
        onOpenChange(false);
        setQuery("");
        onScopeChange(null);
        onHover(null);
    }

    function choose(option: NavigatorOption | undefined) {
        if (option?.kind === "scope") {
            onScopeChange(option.scope);
            setActiveIndex(0);
        } else if (option?.kind === "block") {
            close();
            onOpen(option.entry.block.id);
        }
    }

    function moveActive(index: number) {
        const next = (index + options.length) % Math.max(options.length, 1);
        setActiveIndex(next);
        const option = options[next];
        onHover(option?.kind === "block" ? option.entry.block.id : null);
        document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    }

    return (
        <div className={styles.navigator}>
            {isOpen ? (
                <div className={styles.navigatorField}>
                    <Icon name="search" />
                    {scope != null && (
                        <button
                            type="button"
                            className={styles.navigatorScope}
                            aria-label={`Remove “${scopes.find(({ value }) => value === scope)?.label}”`}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => onScopeChange(null)}
                        >
                            {scopes.find(({ value }) => value === scope)?.label}
                            <Icon name="close" />
                        </button>
                    )}
                    <input
                        ref={inputRef}
                        role="combobox"
                        aria-expanded
                        aria-controls={listId}
                        aria-activedescendant={active != null ? optionId(options.indexOf(active)) : undefined}
                        aria-label="Find a block"
                        placeholder={scope != null ? "Narrow down …" : "Find a block or jump to it …"}
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setActiveIndex(0);
                        }}
                        onBlur={close}
                        onKeyDown={(event) => {
                            if (event.key === "ArrowDown") {
                                event.preventDefault();
                                moveActive(activeIndex + 1);
                            } else if (event.key === "ArrowUp") {
                                event.preventDefault();
                                moveActive(activeIndex - 1);
                            } else if (event.key === "Enter") {
                                event.preventDefault();
                                choose(active);
                            } else if (event.key === "Escape") {
                                event.preventDefault();
                                event.stopPropagation();
                                openerRef.current?.focus();
                                close();
                            } else if (event.key === "Backspace" && query === "" && scope != null) {
                                onScopeChange(null);
                            }
                        }}
                    />
                    <kbd className={styles.navigatorKey}>Esc</kbd>
                </div>
            ) : (
                <>
                    <Tooltip content="Up one level">
                        <IconButton
                            variant="text"
                            color="secondary"
                            size="small"
                            aria-label="Up one level"
                            disabled={openPath.length === 0}
                            onClick={() => onOpen(openPath.at(-2)?.id ?? root.id)}
                        >
                            <Icon name="arrow-up" />
                        </IconButton>
                    </Tooltip>
                    <span className={styles.navigatorCrumbs}>
                        <Breadcrumbs
                            separator="›"
                            maxItems={4}
                            labels={{ breadcrumbs: "Open block" }}
                            items={[
                                { label: root.label, onClick: () => onOpen(root.id) },
                                ...openPath.map((block) => ({ label: blockLabel(block), onClick: () => onOpen(block.id) })),
                            ]}
                        />
                    </span>
                </>
            )}
            {isOpen && (
                <div className={styles.navigatorPopup} onMouseDown={(event) => event.preventDefault()}>
                    <ul id={listId} role="listbox" aria-label="Blocks" className={styles.navigatorList} onMouseLeave={() => onHover(null)}>
                        {options.map((option, index) => {
                            const isActive = option === active;
                            const heading =
                                index === firstBlockIndex ? (
                                    <li role="presentation" className={styles.navigatorHeading}>
                                        {isBrowsing ? "All blocks on this page" : `${found.length} ${found.length === 1 ? "block" : "blocks"}`}
                                    </li>
                                ) : null;
                            if (option.kind === "scope") {
                                const { label, icon } = scopes.find(({ value }) => value === option.scope) ?? scopes[0];
                                return (
                                    <li
                                        key={option.scope}
                                        id={optionId(index)}
                                        role="option"
                                        aria-selected={isActive}
                                        className={styles.navigatorOption}
                                        data-kind="scope"
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => choose(option)}
                                    >
                                        <span className={styles.navigatorIcon}>{icon}</span>
                                        <span className={styles.navigatorText}>
                                            <strong>{label}</strong>
                                        </span>
                                        <span className={styles.navigatorCount}>{option.count}</span>
                                    </li>
                                );
                            }
                            const { block, ancestors } = option.entry;
                            const title = blockTitle(block);
                            const label = blockLabel(block);
                            const missing = isIncomplete(option.entry) ? missingContent(block) : undefined;
                            const isHiddenByParent = ancestors.some((ancestor) => !ancestor.visible);
                            const details = isBrowsing
                                ? title !== label
                                    ? label
                                    : blockTypes[block.type].summary(block)
                                : ["Page", ...ancestors.map(blockLabel), label].join(" › ");
                            return (
                                <Fragment key={block.id}>
                                    {heading}
                                    <li
                                        id={optionId(index)}
                                        role="option"
                                        aria-selected={isActive}
                                        className={styles.navigatorOption}
                                        data-hidden={!block.visible || isHiddenByParent ? "" : undefined}
                                        style={{ "--indent": option.indent } as CSSProperties}
                                        onMouseEnter={() => {
                                            setActiveIndex(index);
                                            onHover(block.id);
                                        }}
                                        onClick={() => choose(option)}
                                    >
                                        <span className={styles.navigatorIcon}>{blockTypes[block.type].icon}</span>
                                        <span className={styles.navigatorText}>
                                            <strong>{highlight(title, words)}</strong>
                                            <span>
                                                {missing != null && (
                                                    <span className={styles.navigatorMissing}>
                                                        <span className={styles.visuallyHidden}>Not on the website: </span>
                                                        {missing}
                                                    </span>
                                                )}
                                                {missing != null && details != null && " · "}
                                                {details}
                                            </span>
                                        </span>
                                        {!block.visible && <NavigatorMark icon={<Icon name="eye-off" />} label="Hidden" />}
                                        {missing != null && <Icon name="pencil-line" />}
                                        {showErrors && hasOwnError(option.entry) && (
                                            <NavigatorMark icon={<span className={styles.navigatorErrorDot} />} label="Has errors" />
                                        )}
                                        {changedIds.has(block.id) && <NavigatorMark icon={<span className={styles.changedDot} />} label="Changed" />}
                                    </li>
                                </Fragment>
                            );
                        })}
                        {options.length === 0 && <li className={styles.navigatorEmpty}>No block matches. Try fewer words.</li>}
                    </ul>
                    <p className={styles.navigatorFooter}>
                        <span>
                            <kbd>↑</kbd>
                            <kbd>↓</kbd> choose
                        </span>
                        <span>
                            <kbd>↵</kbd> open
                        </span>
                        <span>
                            <kbd>/</kbd> anywhere
                        </span>
                    </p>
                </div>
            )}
        </div>
    );
}

interface BlockNavigatorToolsProps extends Pick<BlockNavigatorProps, "entries" | "changedIds" | "showErrors"> {
    onOpenFinder: (scope: FinderScope | null) => void;
}

/** The finder's button, and the number of hidden, unfinished, invalid, and changed blocks, each opening the finder limited to them. */
export function BlockNavigatorTools({ entries, changedIds, showErrors, onOpenFinder }: BlockNavigatorToolsProps) {
    const counts = countScopes({ entries, changedIds, showErrors });
    const statusScopes = scopes.filter(({ value }) => counts[value] > 0);
    return (
        <>
            <Tooltip content="Find a block or jump to it · /">
                <IconButton variant="text" color="secondary" size="small" aria-label="Find a block" onClick={() => onOpenFinder(null)}>
                    <Icon name="search" />
                </IconButton>
            </Tooltip>
            {statusScopes.map(({ value, label, icon }) => (
                <Tooltip key={value} content={`${label}: ${counts[value]}`}>
                    <button
                        type="button"
                        className={styles.navigatorStatus}
                        aria-label={`${label}: ${counts[value]}`}
                        onClick={() => onOpenFinder(value)}
                    >
                        {icon}
                        {counts[value]}
                    </button>
                </Tooltip>
            ))}
        </>
    );
}
