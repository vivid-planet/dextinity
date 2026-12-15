import { useState } from "react";

import { useMediaQuery } from "../../components/appShell/useMediaQuery";
import { CommandPalette, type CommandPaletteItem } from "../../components/commandPalette/CommandPalette";
import { Icon } from "../../components/icon/Icon";
import type { SideNavGroup, SideNavItem } from "../../components/sideNav/SideNav";

export interface ShellCommandPaletteProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    navGroups: SideNavGroup[];
    onNavigate: (id: string) => void;
    navCollapsed: boolean;
    onNavCollapsedChange: (collapsed: boolean) => void;
    onAssistantOpen: () => void;
    /** Leaves out ⌘K / Ctrl+K, e.g. on a docs page with several shells, where each palette would open. */
    disableGlobalKeyboardShortcut?: boolean;
}

function jumpToItems(items: SideNavItem[], onNavigate: (id: string) => void, parent?: SideNavItem): CommandPaletteItem[] {
    return items.flatMap((item) => [
        ...(item.children == null
            ? [
                  {
                      id: item.id,
                      label: item.label,
                      icon: item.icon ?? parent?.icon,
                      keywords: parent != null ? [parent.label] : undefined,
                      onSelect: () => onNavigate(item.id),
                  },
              ]
            : []),
        ...jumpToItems(item.children ?? [], onNavigate, item),
    ]);
}

/**
 * The shell's command palette: jumps to the navigation's pages and runs the shell's commands.
 */
export function ShellCommandPalette({
    open,
    onOpenChange,
    navGroups,
    onNavigate,
    navCollapsed,
    onNavCollapsedChange,
    onAssistantOpen,
    disableGlobalKeyboardShortcut,
}: ShellCommandPaletteProps) {
    const [query, setQuery] = useState("");
    // Below this width, the AppShell shows the navigation as an overlay or a drawer and ignores `navCollapsed`
    const navCollapsible = !useMediaQuery("(width < 1280px)");
    return (
        <CommandPalette
            open={open}
            onOpenChange={(nextOpen) => {
                onOpenChange(nextOpen);
                if (!nextOpen) {
                    setQuery("");
                }
            }}
            query={query}
            onQueryChange={setQuery}
            disableGlobalKeyboardShortcut={disableGlobalKeyboardShortcut}
            groups={[
                {
                    label: "Jump to",
                    items: navGroups.flatMap((group) => jumpToItems(group.items, onNavigate)),
                },
                {
                    label: "Commands",
                    items: [
                        ...(navCollapsible
                            ? [
                                  {
                                      id: "toggle-navigation",
                                      label: navCollapsed ? "Expand navigation" : "Collapse navigation",
                                      icon: <Icon name={navCollapsed ? "pin-right" : "pin-left"} />,
                                      onSelect: () => onNavCollapsedChange(!navCollapsed),
                                  },
                              ]
                            : []),
                        {
                            id: "open-assistant",
                            label: "Open AI assistant",
                            icon: <Icon name="spark" />,
                            onSelect: onAssistantOpen,
                        },
                    ],
                },
            ]}
        />
    );
}
