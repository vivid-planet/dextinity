import type { SvgIconProps } from "@mui/material";
import { type ComponentType, type KeyboardEvent, type ReactNode, useMemo, useState } from "react";

import { getEntityType } from "./shared/entityTypes";
import type { SearchResult } from "./shared/types";
import { useFullTextSearch } from "./shared/useFullTextSearch";
import { useListKeyboardNavigation } from "./shared/useListKeyboardNavigation";
import { useRecentSearches } from "./shared/useRecentSearches";

export interface QuickAction {
    id: string;
    label: ReactNode;
    icon: ComponentType<SvgIconProps>;
    keywords: string;
}

export type PaletteItem =
    | { kind: "result"; key: string; result: SearchResult }
    | { kind: "recentResult"; key: string; result: SearchResult }
    | { kind: "quickAction"; key: string; action: QuickAction }
    | { kind: "scope"; key: string; entityName: string };

export const allEntitiesFilter = "all";

interface Options {
    quickActions: QuickAction[];
    onSelectResult: (result: SearchResult) => void;
    onQuickAction: (action: QuickAction) => void;
    onClose: () => void;
    enabledEntityNames: string[];
    keepEntityFilter?: boolean;
    showScopeSuggestions?: boolean;
    commandPrefix?: string;
}

export function useCommandPalette({
    quickActions,
    onSelectResult,
    onQuickAction,
    onClose,
    enabledEntityNames,
    keepEntityFilter,
    showScopeSuggestions,
    commandPrefix,
}: Options) {
    const [search, setSearch] = useState("");
    const [entityFilter, setEntityFilter] = useState(allEntitiesFilter);
    const recentSearches = useRecentSearches();
    const isCommandMode = commandPrefix !== undefined && search.startsWith(commandPrefix);
    const query = isCommandMode ? "" : search;
    // A large limit so the type filter can show counts. With the real API, the counts per type should come from the server.
    const fullTextSearch = useFullTextSearch({ search: query, limit: 50 });

    const isSearchEmpty = search.trim().length === 0;
    const isQueryEmpty = query.trim().length === 0;

    const visibleResults = useMemo(
        () => fullTextSearch.results.filter((result) => enabledEntityNames.includes(result.entityName)),
        [fullTextSearch.results, enabledEntityNames],
    );
    const visibleTotalCount = visibleResults.length;

    const entityCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const result of visibleResults) {
            counts.set(result.entityName, (counts.get(result.entityName) ?? 0) + 1);
        }
        return [...counts.entries()].map(([entityName, count]) => ({ entityName, count }));
    }, [visibleResults]);

    const typedScopeEntityNames = useMemo(() => {
        const typedWord = query.trim().toLowerCase();
        if (!showScopeSuggestions || entityFilter !== allEntitiesFilter || typedWord.length < 2 || /\s/.test(typedWord)) {
            return [];
        }
        return enabledEntityNames.filter(
            (entityName) => getEntityType(entityName).searchPrefix.startsWith(typedWord) || entityName.toLowerCase().startsWith(typedWord),
        );
    }, [query, showScopeSuggestions, entityFilter, enabledEntityNames]);

    const isEntityFilterAvailable = keepEntityFilter
        ? enabledEntityNames.includes(entityFilter)
        : entityCounts.some(({ entityName }) => entityName === entityFilter);
    const activeEntityFilter = isEntityFilterAvailable ? entityFilter : allEntitiesFilter;

    const items = useMemo<PaletteItem[]>(() => {
        if (isCommandMode) {
            const commandSearch = search.slice(commandPrefix.length).trim().toLowerCase();
            return quickActions
                .filter((action) => action.keywords.toLowerCase().includes(commandSearch))
                .map((action): PaletteItem => ({ kind: "quickAction", key: `action:${action.id}`, action }));
        }
        if (isQueryEmpty) {
            const scopeItems =
                showScopeSuggestions && activeEntityFilter === allEntitiesFilter
                    ? enabledEntityNames.map((entityName): PaletteItem => ({ kind: "scope", key: `scope:${entityName}`, entityName }))
                    : [];
            return [
                ...scopeItems,
                ...recentSearches.results.map((result): PaletteItem => ({
                    kind: "recentResult",
                    key: `recent:${result.entityName}:${result.id}`,
                    result,
                })),
                ...quickActions.map((action): PaletteItem => ({ kind: "quickAction", key: `action:${action.id}`, action })),
            ];
        }
        const typedScopeItems = typedScopeEntityNames.map((entityName): PaletteItem => ({ kind: "scope", key: `scope:${entityName}`, entityName }));
        if (fullTextSearch.areResultsStale) {
            return typedScopeItems;
        }
        const groupOrder = entityCounts.map(({ entityName }) => entityName);
        const resultItems = visibleResults
            .filter((result) => activeEntityFilter === allEntitiesFilter || result.entityName === activeEntityFilter)
            .sort((a, b) => groupOrder.indexOf(a.entityName) - groupOrder.indexOf(b.entityName))
            .map((result): PaletteItem => ({ kind: "result", key: `result:${result.entityName}:${result.id}`, result }));
        return [...typedScopeItems, ...resultItems];
    }, [
        typedScopeEntityNames,
        isCommandMode,
        isQueryEmpty,
        search,
        commandPrefix,
        showScopeSuggestions,
        enabledEntityNames,
        recentSearches.results,
        quickActions,
        fullTextSearch.areResultsStale,
        visibleResults,
        activeEntityFilter,
        entityCounts,
    ]);

    const selectItem = (item: PaletteItem) => {
        if (item.kind === "scope") {
            setEntityFilter(item.entityName);
            if (!isQueryEmpty) {
                setSearch("");
            }
            return;
        }
        if (item.kind === "quickAction") {
            onQuickAction(item.action);
        } else {
            recentSearches.addTerm(search);
            recentSearches.addResult(item.result);
            onSelectResult(item.result);
        }
        onClose();
    };

    const keyboardNavigation = useListKeyboardNavigation({
        items,
        onSelect: selectItem,
        onEscape: () => {
            if (!isSearchEmpty) {
                setSearch("");
            } else if (keepEntityFilter && activeEntityFilter !== allEntitiesFilter) {
                setEntityFilter(allEntitiesFilter);
            } else {
                onClose();
            }
        },
    });

    const filterKeys = [allEntitiesFilter, ...(keepEntityFilter ? enabledEntityNames : entityCounts.map(({ entityName }) => entityName))];
    const canCycleFilter = !isCommandMode && filterKeys.length > 1 && (keepEntityFilter || !isQueryEmpty);

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Tab" && !event.shiftKey && typedScopeEntityNames.length > 0) {
            event.preventDefault();
            selectItem({ kind: "scope", key: `scope:${typedScopeEntityNames[0]}`, entityName: typedScopeEntityNames[0] });
            return;
        }
        if (event.key === "Tab" && canCycleFilter) {
            event.preventDefault();
            const direction = event.shiftKey ? -1 : 1;
            const currentIndex = filterKeys.indexOf(activeEntityFilter);
            setEntityFilter(filterKeys[(currentIndex + direction + filterKeys.length) % filterKeys.length]);
            return;
        }
        keyboardNavigation.handleKeyDown(event);
    };

    return {
        search,
        setSearch,
        isSearchEmpty,
        isQueryEmpty,
        isCommandMode,
        canCycleFilter,
        items,
        selectItem,
        recentSearches,
        entityCounts,
        entityFilter: activeEntityFilter,
        setEntityFilter,
        ...fullTextSearch,
        visibleResults,
        visibleTotalCount,
        ...keyboardNavigation,
        handleKeyDown,
    };
}
