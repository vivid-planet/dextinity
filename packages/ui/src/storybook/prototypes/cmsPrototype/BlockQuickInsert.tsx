import { Popover } from "@base-ui/react/popover";
import { type RefObject, useEffect, useId, useRef, useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import { popupCollisionPadding } from "../../../utils/popupCollisionPadding";
import styles from "./cmsPrototype.module.scss";
import { blockTypes, matchBlockTypes, type PageBlockType } from "./pageBlocks";
import type { EditorPreferences } from "./useEditorPreferences";

/** Up to this number, the menu lists every type instead of the favorites and the last used ones. */
const maxListedTypes = 5;
const maxRecentTypes = 3;

/** The room the menu needs below the +; with less, it opens on the side with more room. */
const menuHeight = 400;

function chooseSide(anchor: HTMLElement) {
    const { top, bottom } = anchor.getBoundingClientRect();
    const roomBelow = window.innerHeight - bottom;
    return roomBelow >= menuHeight || roomBelow >= top ? "bottom" : "top";
}

interface BlockQuickInsertProps {
    /** The + the menu belongs to; the menu is open while it is set. */
    anchor: HTMLElement | null;
    /** Where the block goes, e.g. "After “Heading”". */
    place: string;
    types: PageBlockType[];
    preferences: EditorPreferences;
    /** The copied blocks that fit here, e.g. "“Heading”"; unset when there are none. */
    pasteLabel?: string;
    onPaste: () => void;
    onSelect: (type: PageBlockType) => void;
    onShowAll: () => void;
    onClose: () => void;
}

/**
 * The menu at a +: the favorites and the last used blocks, with the focus in the search. Typing searches all blocks and Enter adds the
 * first result. Without a search, Enter shows all blocks in the drawer.
 */
export function BlockQuickInsert({ anchor, onClose, ...props }: BlockQuickInsertProps) {
    // Keeps the content while the menu fades out
    const [lastAnchor, setLastAnchor] = useState(anchor);
    // Set once on opening, so the menu doesn't change sides when the results get fewer
    const [side, setSide] = useState<"top" | "bottom">("bottom");
    if (anchor != null && anchor !== lastAnchor) {
        setLastAnchor(anchor);
        setSide(chooseSide(anchor));
    }
    const inputRef = useRef<HTMLInputElement>(null);
    const isDismissed = useRef(false);

    useEffect(() => {
        anchor?.setAttribute("data-menu-open", "");
        anchor?.setAttribute("aria-expanded", "true");
        return () => {
            anchor?.removeAttribute("data-menu-open");
            anchor?.removeAttribute("aria-expanded");
        };
    }, [anchor]);

    return (
        <Popover.Root
            open={anchor != null}
            onOpenChange={(isOpen, { event, reason }) => {
                // A click on the + closes the menu itself
                if (!isOpen && !(event.target instanceof Node && anchor?.contains(event.target))) {
                    isDismissed.current = reason === "escape-key";
                    onClose();
                }
            }}
        >
            <Popover.Portal container={lastAnchor?.closest<HTMLElement>("[data-dextinity-color-scheme]") ?? undefined}>
                <Popover.Positioner
                    anchor={lastAnchor}
                    side={side}
                    collisionAvoidance={{ side: "none", align: "shift" }}
                    align="center"
                    sideOffset={8}
                    collisionPadding={popupCollisionPadding}
                    className={styles.quickInsertPositioner}
                >
                    <Popover.Popup
                        className={styles.quickInsert}
                        aria-label={`Add block · ${props.place}`}
                        initialFocus={inputRef}
                        finalFocus={() => {
                            const shouldReturn = isDismissed.current;
                            isDismissed.current = false;
                            return shouldReturn ? lastAnchor : false;
                        }}
                    >
                        <QuickInsertContent {...props} inputRef={inputRef} />
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}

type QuickInsertOption = { kind: "paste" } | { kind: "type"; type: PageBlockType } | { kind: "all" };

function QuickInsertContent({
    types,
    preferences,
    pasteLabel,
    onPaste,
    onSelect,
    onShowAll,
    inputRef,
}: Omit<BlockQuickInsertProps, "anchor" | "place" | "onClose"> & { inputRef: RefObject<HTMLInputElement | null> }) {
    const [query, setQuery] = useState("");
    // Unset until an arrow key is used, so Enter doesn't add a block nobody chose
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const listId = useId();
    const isSearching = query.trim() !== "";
    const favorites = preferences.favoriteTypes.filter((type) => types.includes(type)).slice(0, maxListedTypes);
    const recent = preferences.recentTypes.filter((type) => types.includes(type) && !favorites.includes(type)).slice(0, maxRecentTypes);
    const typeGroups = isSearching
        ? [{ title: "Results", types: matchBlockTypes(types, query) }]
        : types.length <= maxListedTypes
          ? [{ title: "Blocks", types }]
          : [
                { title: "Favorites", types: favorites },
                { title: "Last used", types: recent },
            ];
    const groups: { title: string; options: QuickInsertOption[] }[] = [
        { title: "Clipboard", options: !isSearching && pasteLabel != null ? [{ kind: "paste" as const }] : [] },
        ...typeGroups.map(({ title, types: groupTypes }) => ({ title, options: groupTypes.map((type) => ({ kind: "type" as const, type })) })),
    ].filter(({ options }) => options.length > 0);
    const allOption: QuickInsertOption = { kind: "all" };
    const options = [...groups.flatMap((group) => group.options), allOption];
    // Enter takes the first result, or shows all blocks when nothing is searched or found
    const enterIndex = activeIndex ?? (isSearching ? 0 : options.length - 1);
    const markedIndex = activeIndex ?? (isSearching ? 0 : null);
    const optionId = (index: number) => `${listId}-${index}`;

    function choose(option: QuickInsertOption) {
        if (option.kind === "paste") {
            onPaste();
        } else if (option.kind === "type") {
            onSelect(option.type);
        } else {
            onShowAll();
        }
    }

    function moveActive(step: 1 | -1) {
        const start = markedIndex ?? (step === 1 ? -1 : options.length);
        const next = (start + step + options.length) % options.length;
        setActiveIndex(next);
        document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    }

    const optionProps = (option: QuickInsertOption, index: number) => ({
        id: optionId(index),
        role: "option",
        "aria-selected": markedIndex === index,
        className: styles.navigatorOption,
        onClick: () => choose(option),
    });

    return (
        <>
            <div className={styles.navigatorField}>
                <Icon name="search" />
                <input
                    ref={inputRef}
                    role="combobox"
                    aria-expanded
                    aria-autocomplete="list"
                    aria-controls={listId}
                    aria-activedescendant={markedIndex != null ? optionId(markedIndex) : undefined}
                    aria-label="Search blocks"
                    aria-describedby={isSearching ? undefined : `${listId}-hint`}
                    placeholder="Search blocks"
                    autoComplete="off"
                    value={query}
                    onChange={(event) => {
                        // Above the +, a menu that gets smaller would move the search away while typing
                        const popup = event.currentTarget.closest<HTMLElement>("[data-side='top'][role='dialog']");
                        if (popup != null && popup.style.minBlockSize === "") {
                            popup.style.minBlockSize = `${popup.offsetHeight}px`;
                        }
                        setQuery(event.target.value);
                        setActiveIndex(null);
                    }}
                    onKeyDown={(event) => {
                        if (event.nativeEvent.isComposing) {
                            return;
                        }
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                            event.preventDefault();
                            moveActive(event.key === "ArrowDown" ? 1 : -1);
                        } else if (event.key === "Enter") {
                            event.preventDefault();
                            choose(options[enterIndex]);
                        }
                    }}
                />
                <span id={`${listId}-hint`} hidden>
                    Enter shows all blocks
                </span>
            </div>
            {/* The focus stays in the search */}
            <div id={listId} role="listbox" aria-label="Blocks" className={styles.quickInsertList} onMouseDown={(event) => event.preventDefault()}>
                <div role="presentation" className={styles.quickInsertScroll}>
                    {groups.map(({ title, options: groupOptions }) => (
                        <div key={title} role="group" aria-label={title}>
                            {!isSearching && (
                                <div role="presentation" className={styles.navigatorHeading}>
                                    {title}
                                </div>
                            )}
                            {groupOptions.map((option) => {
                                const { icon, label, description } =
                                    option.kind === "type"
                                        ? blockTypes[option.type]
                                        : { icon: <Icon name="paste-add" />, label: `Paste ${pasteLabel}`, description: "Copied blocks" };
                                const index = options.indexOf(option);
                                return (
                                    <div key={option.kind === "type" ? option.type : option.kind} {...optionProps(option, index)}>
                                        <span className={styles.navigatorIcon}>{icon}</span>
                                        <span className={styles.navigatorText}>
                                            <strong>{label}</strong>
                                            <span>{description}</span>
                                        </span>
                                        {enterIndex === index && <kbd className={styles.navigatorKey}>↵</kbd>}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                    {isSearching && groups.length === 0 && (
                        <p role="presentation" className={styles.navigatorEmpty}>
                            No block matches “{query.trim()}”.
                        </p>
                    )}
                </div>
                <div role="presentation" className={styles.quickInsertFooter}>
                    <div {...optionProps(allOption, options.length - 1)}>
                        <span className={styles.navigatorIcon}>
                            <Icon name="grid" />
                        </span>
                        <span className={styles.navigatorText}>
                            <strong>All blocks</strong>
                        </span>
                        {enterIndex === options.length - 1 && <kbd className={styles.navigatorKey}>↵</kbd>}
                    </div>
                </div>
            </div>
        </>
    );
}
