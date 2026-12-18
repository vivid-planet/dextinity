import type { SideNavGroup, SideNavItem } from "./SideNav";

/**
 * Returns the ids of the entries above the one with `id`, outermost first: the entries to open so the current entry is visible.
 */
export function getSideNavAncestorIds(groups: SideNavGroup[], id: string): string[] {
    function find(items: SideNavItem[], path: string[]): string[] | undefined {
        for (const item of items) {
            if (item.id === id) {
                return path;
            }
            if (item.children != null) {
                const found = find(item.children, [...path, item.id]);
                if (found != null) {
                    return found;
                }
            }
        }
        return undefined;
    }
    for (const group of groups) {
        const found = find(group.items, []);
        if (found != null) {
            return found;
        }
    }
    return [];
}
