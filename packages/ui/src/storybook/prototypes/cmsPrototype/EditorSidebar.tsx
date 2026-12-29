import { type KeyboardEvent, type ReactNode, useSyncExternalStore } from "react";

import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Panel } from "../../../components/panel/Panel";
import { Tabs } from "../../../components/tabs/Tabs";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import type { EditorPreferences } from "./useEditorPreferences";

// The collapsed navigation, the sidebar, the preview at a phone's width, and the editor side by side
const minWindowWidth = 1240;
const assistantWidth = 400;
const expandedNavigationWidth = 230;

function subscribeToResize(onChange: () => void) {
    window.addEventListener("resize", onChange);
    return () => window.removeEventListener("resize", onChange);
}

/** Whether the window has room for the sidebar next to the preview and the editor, with the navigation collapsed or expanded. */
export function useSidebarRoom(isAssistantOpen: boolean) {
    const windowWidth = useSyncExternalStore(subscribeToResize, () => window.innerWidth);
    const freeWidth = windowWidth - minWindowWidth - (isAssistantOpen ? assistantWidth : 0);
    return { isEnough: freeWidth >= 0, isEnoughWithNavigation: freeWidth >= expandedNavigationWidth };
}

interface EditorSidebarProps {
    tab: EditorPreferences["sidebarTab"];
    onTabChange: (tab: EditorPreferences["sidebarTab"]) => void;
    /** The place chosen with a +, e.g. "After “Heading”"; unset, each block goes to its default place. */
    place?: string;
    /** The ID of the element with the place, which describes the search that gets the focus. */
    placeId: string;
    onPlaceClear: () => void;
    onClose: () => void;
    blocks: ReactNode;
    assets: ReactNode;
}

/**
 * The blocks and assets beside the preview: they stay while the page is built, and are added with a click or dragged to their place.
 */
export function EditorSidebar({ tab, onTabChange, place, placeId, onPlaceClear, onClose, blocks, assets }: EditorSidebarProps) {
    function onKeyDown(event: KeyboardEvent<HTMLElement>) {
        // In a search with text, Escape clears the text first
        const hasSearchText = event.target instanceof HTMLInputElement && event.target.value !== "";
        if (event.key === "Escape" && place != null && !hasSearchText) {
            event.preventDefault();
            onPlaceClear();
        }
    }

    const content = (children: ReactNode) => (
        <div className={styles.sidebarContent}>
            {place != null && (
                <div className={styles.sidebarPlace}>
                    <Icon name="plus" />
                    <span className={styles.sidebarPlaceText} aria-hidden>
                        {place}
                    </span>
                    <Tooltip content="Clear the place">
                        <IconButton variant="text" color="secondary" size="small" aria-label="Clear the place" onClick={onPlaceClear}>
                            <Icon name="close" />
                        </IconButton>
                    </Tooltip>
                </div>
            )}
            {children}
        </div>
    );

    return (
        <Panel className={styles.sidebar} aria-label="Blocks and assets" onKeyDown={onKeyDown}>
            {/* Always there, as screen readers only announce changes of an existing element */}
            <span id={placeId} role="status" className={styles.visuallyHidden}>
                {place}
            </span>
            <div className={styles.sidebarClose}>
                <Tooltip content="Close the sidebar">
                    <IconButton variant="text" color="secondary" size="small" aria-label="Close the sidebar" onClick={onClose}>
                        <Icon name="close" />
                    </IconButton>
                </Tooltip>
            </div>
            <Tabs
                aria-label="Blocks and assets"
                className={styles.sidebarTabs}
                value={tab}
                onChange={onTabChange}
                items={[
                    { value: "blocks", label: "Blocks", panel: content(blocks) },
                    { value: "assets", label: "Assets", panel: content(assets) },
                ]}
            />
        </Panel>
    );
}
