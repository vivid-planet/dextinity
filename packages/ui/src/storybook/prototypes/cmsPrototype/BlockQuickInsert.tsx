import { Popover } from "@base-ui/react/popover";
import { type RefObject, useEffect, useId, useRef, useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import { KeyboardShortcut } from "../../../components/keyboardShortcut/KeyboardShortcut";
import { matchesKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { popupCollisionPadding } from "../../../utils/popupCollisionPadding";
import styles from "./cmsPrototype.module.scss";
import { blockTypes, groupBlockTypes, matchBlockTypes, type PageBlockType, toggleFavoriteType } from "./pageBlocks";
import type { EditorPreferences } from "./useEditorPreferences";

/** The room the menu needs below the +; with less, it opens on the side with more room. */
const menuHeight = 460;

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
    onPreferencesChange: (change: Partial<EditorPreferences>) => void;
    onClose: () => void;
}

/**
 * The menu at a +: all blocks that fit there, the favorites first, with the focus in the search. Enter adds the first result, or the
 * block chosen with the arrow keys; without either, it does nothing, so no block is added by accident.
 */
export function BlockQuickInsert({ anchor, onClose, place, types, pasteLabel, ...props }: BlockQuickInsertProps) {
    // The menu fades out at its place and with its content, which are gone once it is closed
    const lastContent = useRef({ place, types, pasteLabel });
    if (anchor != null) {
        lastContent.current = { place, types, pasteLabel };
    }
    const content = lastContent.current;
    const [lastAnchor, setLastAnchor] = useState(anchor);
    const [wasOpen, setWasOpen] = useState(anchor != null);
    // Set once on opening, so the menu doesn't change sides when the results get fewer
    const [side, setSide] = useState<"top" | "bottom">("bottom");
    if (wasOpen !== (anchor != null) || (anchor != null && anchor !== lastAnchor)) {
        setWasOpen(anchor != null);
        if (anchor != null) {
            setLastAnchor(anchor);
            setSide(chooseSide(anchor));
        }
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
                        aria-label={`Add block · ${content.place}`}
                        initialFocus={inputRef}
                        finalFocus={() => {
                            const shouldReturn = isDismissed.current;
                            isDismissed.current = false;
                            return shouldReturn ? lastAnchor : false;
                        }}
                    >
                        <QuickInsertContent {...props} types={content.types} pasteLabel={content.pasteLabel} inputRef={inputRef} />
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}

type QuickInsertOption = "paste" | PageBlockType;

function QuickInsertContent({
    types,
    preferences,
    onPreferencesChange,
    pasteLabel,
    onPaste,
    onSelect,
    inputRef,
}: Omit<BlockQuickInsertProps, "anchor" | "place" | "onClose"> & { inputRef: RefObject<HTMLInputElement | null> }) {
    const [query, setQuery] = useState("");
    // Unset until an arrow key is used, so Enter doesn't add a block nobody chose
    const [activeOption, setActiveOption] = useState<QuickInsertOption | null>(null);
    const [announcement, setAnnouncement] = useState("");
    const listId = useId();
    const isSearching = query.trim() !== "";
    const typeGroups = isSearching ? [{ title: "Results", types: matchBlockTypes(types, query) }] : groupBlockTypes(types, preferences.favoriteTypes);
    const groups: { title: string; options: QuickInsertOption[] }[] = [
        { title: "Clipboard", options: !isSearching && pasteLabel != null ? ["paste" as const] : [] },
        ...typeGroups.map((group) => ({ title: group.title, options: group.types })),
    ].filter(({ options }) => options.length > 0);
    const options = groups.flatMap((group) => group.options);
    const markedOption = activeOption ?? (isSearching ? options.at(0) : undefined);
    const optionId = (option: QuickInsertOption) => `${listId}-${option}`;

    useEffect(() => {
        // Also after the marked block moved to another group as a favorite
        if (activeOption != null) {
            document.getElementById(`${listId}-${activeOption}`)?.scrollIntoView({ block: "nearest" });
        }
    }, [activeOption, listId, preferences.favoriteTypes]);

    function choose(option: QuickInsertOption) {
        if (option === "paste") {
            onPaste();
        } else {
            onSelect(option);
        }
    }

    function moveActive(step: 1 | -1) {
        if (options.length > 0) {
            const start = markedOption != null ? options.indexOf(markedOption) : step === 1 ? -1 : options.length;
            setActiveOption(options[(start + step + options.length) % options.length]);
        }
    }

    function toggleFavorite(type: PageBlockType) {
        const isFavorite = preferences.favoriteTypes.includes(type);
        setAnnouncement(`${blockTypes[type].label} ${isFavorite ? "removed from" : "added to"} favorites`);
        onPreferencesChange({ favoriteTypes: toggleFavoriteType(preferences.favoriteTypes, type) });
    }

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
                    aria-activedescendant={markedOption != null ? optionId(markedOption) : undefined}
                    aria-label="Search blocks"
                    aria-describedby={`${listId}-keys`}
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
                        setActiveOption(null);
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
                            if (markedOption != null) {
                                choose(markedOption);
                            }
                        } else if (matchesKeyboardShortcut(event, "mod+d")) {
                            event.preventDefault();
                            if (markedOption != null && markedOption !== "paste") {
                                toggleFavorite(markedOption);
                            }
                        }
                    }}
                />
            </div>
            {/* The focus stays in the search */}
            <div id={listId} role="listbox" aria-label="Blocks" className={styles.quickInsertScroll} onMouseDown={(event) => event.preventDefault()}>
                {groups.map(({ title, options: groupOptions }) => (
                    <div key={title} role="group" aria-label={title}>
                        <div role="presentation" className={styles.navigatorHeading}>
                            {title}
                        </div>
                        {groupOptions.map((option) => {
                            const { icon, label, description } =
                                option !== "paste"
                                    ? blockTypes[option]
                                    : { icon: <Icon name="paste-add" />, label: `Paste ${pasteLabel}`, description: "Copied blocks" };
                            const isFavorite = option !== "paste" && preferences.favoriteTypes.includes(option);
                            return (
                                <div
                                    key={option}
                                    id={optionId(option)}
                                    role="option"
                                    aria-selected={markedOption === option}
                                    className={styles.navigatorOption}
                                    onClick={() => choose(option)}
                                >
                                    <span className={styles.navigatorIcon}>{icon}</span>
                                    <span className={styles.navigatorText}>
                                        <strong>{label}</strong>
                                        <span>{description}</span>
                                        {isFavorite && <span className={styles.visuallyHidden}>Favorite</span>}
                                    </span>
                                    {markedOption === option && <kbd className={styles.navigatorKey}>↵</kbd>}
                                    {option !== "paste" && (
                                        // For the mouse only: an option can't contain a button, so the keyboard has its own shortcut
                                        <span
                                            aria-hidden
                                            className={styles.quickInsertStar}
                                            data-favorite={isFavorite ? "" : undefined}
                                            title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                toggleFavorite(option);
                                            }}
                                        >
                                            <Icon name={isFavorite ? "star-fill" : "star-add"} />
                                        </span>
                                    )}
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
            <span role="status" className={styles.visuallyHidden}>
                {announcement}
            </span>
            <p id={`${listId}-keys`} className={styles.navigatorFooter}>
                <span>
                    <kbd>↑</kbd>
                    <kbd>↓</kbd> choose
                </span>
                <span>
                    <kbd>↵</kbd> add
                </span>
                <span>
                    <KeyboardShortcut shortcut="mod+d" /> favorite
                </span>
            </p>
        </>
    );
}
