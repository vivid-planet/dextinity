import { type CSSProperties, Fragment, type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";

import { Breadcrumbs } from "../../breadcrumbs/Breadcrumbs";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Tooltip } from "../../tooltip/Tooltip";
import styles from "./pageDetail.module.scss";
import { blockError, blockIcon, blockSearchText, blockTitle, blockTypeLabel, type OutlineEntry, type SampleBlock } from "./pageDetailStoryParts";

/** The blocks the finder is limited to. */
export type FinderScope = "hidden" | "errors";

const scopes: { value: FinderScope; label: string; icon: ReactNode }[] = [
    { value: "hidden", label: "Hidden blocks", icon: <Icon name="eye-off" /> },
    { value: "errors", label: "Blocks with errors", icon: <span className={styles.navigatorErrorDot} /> },
];

const inScope: Record<FinderScope, (entry: OutlineEntry) => boolean> = {
    hidden: ({ block }) => !block.visible,
    errors: ({ block }) => blockError(block) != null,
};

/** The number of blocks in each scope; errors count only once they are shown, after saving was tried. */
function countScopes(entries: OutlineEntry[], showErrors: boolean): Record<FinderScope, number> {
    return {
        hidden: entries.filter(inScope.hidden).length,
        errors: showErrors ? entries.filter(inScope.errors).length : 0,
    };
}

const finderTexts = {
    escape: "Esc",
    empty: "No block matches. Try fewer words.",
    keys: [
        { keys: ["↑", "↓"], action: "choose" },
        { keys: ["↵"], action: "open" },
        { keys: ["/"], action: "anywhere" },
    ],
};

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
    /** Whether the blocks' errors are shown, i.e. after saving was tried. */
    showErrors: boolean;
    /** The open block and the blocks it is in, outermost first; empty on the page's level. */
    openPath: SampleBlock[];
    onOpen: (id: string | null) => void;
    onHover: (id: string | null) => void;
    /** Whether the finder is open, e.g. from `BlockNavigatorTools`. */
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    /** The blocks the finder is limited to, `null` for all. */
    scope: FinderScope | null;
    onScopeChange: (scope: FinderScope | null) => void;
    /** The fields of the open block, which take the focus after the finder opened the block. */
    openBlockRef: RefObject<HTMLElement | null>;
}

/**
 * The row above the blocks that tells where the editor is, and the finder that jumps to any block. The finder opens with `/` or from
 * `BlockNavigatorTools`, there also limited to the hidden or the invalid blocks, and lists the whole page as an outline, with the hidden and the invalid blocks first when there are any. Typing
 * finds blocks on all levels; each result names the blocks it is in, and the arrow keys and Enter open it.
 */
export function BlockNavigator({
    entries,
    showErrors,
    openPath,
    onOpen,
    onHover,
    isOpen,
    onOpenChange,
    scope,
    onScopeChange,
    openBlockRef,
}: BlockNavigatorProps) {
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const openerRef = useRef<HTMLElement | null>(null);
    const focusAfterClosingRef = useRef<"opener" | "openBlock" | null>(null);
    const listId = useId();
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const counts = countScopes(entries, showErrors);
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
    const scopeLabel = scopes.find(({ value }) => value === scope)?.label;

    useEffect(() => {
        if (isOpen) {
            setActiveIndex(0);
            openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            inputRef.current?.focus();
            return;
        }
        // Only the keyboard and choosing a block move the focus; a click elsewhere has already moved it
        if (focusAfterClosingRef.current === "openBlock") {
            openBlockRef.current?.focus();
        } else if (focusAfterClosingRef.current === "opener") {
            const opener = openerRef.current;
            const hasOpener = opener != null && opener !== document.body && opener.isConnected;
            (hasOpener ? opener : rootRef.current?.querySelector<HTMLElement>("button:not(:disabled), a"))?.focus();
        }
        focusAfterClosingRef.current = null;
    }, [isOpen, openBlockRef]);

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
            focusAfterClosingRef.current = "openBlock";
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
        <div ref={rootRef} className={styles.navigator}>
            {isOpen ? (
                <div
                    className={styles.navigatorField}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                            close();
                        }
                    }}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            event.preventDefault();
                            event.stopPropagation();
                            focusAfterClosingRef.current = "opener";
                            close();
                        }
                    }}
                >
                    <Icon name="search" />
                    {scope != null && (
                        <button
                            type="button"
                            className={styles.navigatorScope}
                            aria-label={`Remove “${scopeLabel}”`}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                                inputRef.current?.focus();
                                onScopeChange(null);
                            }}
                        >
                            {scopeLabel}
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
                            } else if (event.key === "Backspace" && query === "" && scope != null) {
                                onScopeChange(null);
                            }
                        }}
                    />
                    <kbd className={styles.navigatorKey}>{finderTexts.escape}</kbd>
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
                            onClick={() => onOpen(openPath.at(-2)?.id ?? null)}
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
                                { label: "Page", onClick: () => onOpen(null) },
                                ...openPath.map((block) => ({ label: blockTitle(block), onClick: () => onOpen(block.id) })),
                            ]}
                        />
                    </span>
                </>
            )}
            {isOpen && (
                // Keeps the focus in the search field while the pointer chooses a block
                <div className={styles.navigatorPopup} onMouseDown={(event) => event.preventDefault()}>
                    <ul
                        id={listId}
                        role="listbox"
                        aria-label="Blocks on this page"
                        className={styles.navigatorList}
                        onMouseLeave={() => onHover(null)}
                    >
                        {options.map((option, index) => {
                            const isActive = option === active;
                            if (option.kind === "scope") {
                                const { label, icon } = scopes.find(({ value }) => value === option.scope) ?? scopes[0];
                                return (
                                    <li
                                        key={option.scope}
                                        id={optionId(index)}
                                        role="option"
                                        aria-selected={isActive}
                                        className={styles.navigatorOption}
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
                            const isHiddenByParent = ancestors.some((ancestor) => !ancestor.visible);
                            return (
                                <Fragment key={block.id}>
                                    {index === firstBlockIndex && (
                                        <li role="presentation" className={styles.navigatorHeading}>
                                            {isBrowsing ? "All blocks on this page" : `${found.length} ${found.length === 1 ? "block" : "blocks"}`}
                                        </li>
                                    )}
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
                                        <span className={styles.navigatorIcon}>{blockIcon(block)}</span>
                                        <span className={styles.navigatorText}>
                                            <strong>{highlight(title, words)}</strong>
                                            <span>
                                                {isBrowsing
                                                    ? blockTypeLabel(block)
                                                    : ["Page", ...ancestors.map(blockTitle), blockTypeLabel(block)].join(" › ")}
                                            </span>
                                        </span>
                                        {!block.visible && <Icon name="eye-off" />}
                                        {showErrors && inScope.errors(option.entry) && <span className={styles.navigatorErrorDot} />}
                                    </li>
                                </Fragment>
                            );
                        })}
                        {options.length === 0 && <li className={styles.navigatorEmpty}>{finderTexts.empty}</li>}
                    </ul>
                    <p className={styles.navigatorFooter}>
                        {finderTexts.keys.map(({ keys, action }) => (
                            <span key={action}>
                                {keys.map((key) => (
                                    <kbd key={key}>{key}</kbd>
                                ))}{" "}
                                {action}
                            </span>
                        ))}
                    </p>
                </div>
            )}
        </div>
    );
}

interface BlockNavigatorToolsProps extends Pick<BlockNavigatorProps, "entries" | "showErrors"> {
    onOpenFinder: (scope: FinderScope | null) => void;
}

/** Beside the checkbox of the page's blocks: the finder's button, and the number of hidden and of invalid blocks, each opening the finder limited to them. */
export function BlockNavigatorTools({ entries, showErrors, onOpenFinder }: BlockNavigatorToolsProps) {
    const counts = countScopes(entries, showErrors);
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
