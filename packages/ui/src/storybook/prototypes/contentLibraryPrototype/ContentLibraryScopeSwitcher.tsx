import { useState } from "react";

import { ScopeSwitcher, type ScopeSwitcherDimension } from "../../../components/scopeSwitcher/ScopeSwitcher";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { useContentLibrary } from "./ContentLibraryContext";
import { findScope, languages, scopeForSwitcherValue, sites } from "./contentLibraryData";

const dimensions: ScopeSwitcherDimension[] = [
    { key: "site", label: "Site", options: sites },
    { key: "language", label: "Language", options: languages },
];

/** The scope switcher of the top bar, with the Content Library as one more scope. */
export function ContentLibraryScopeSwitcher() {
    const { scopeId, setScopeId, recentScopeIds, setHighlightedBlockId } = useContentLibrary();
    const navigation = usePrototypeNavigation();
    const [open, setOpen] = useState(false);
    const scope = findScope(scopeId);
    return (
        <ScopeSwitcher
            dimensions={dimensions}
            value={[scope.site, scope.language]}
            onChange={(value) => {
                // A site without the chosen language opens in its first one, which can be the current scope
                const { id: nextScopeId } = scopeForSwitcherValue(value);
                if (nextScopeId === scopeId) {
                    return;
                }
                navigation?.leave?.(() => {
                    setScopeId(nextScopeId);
                    setHighlightedBlockId(null);
                    // A page or an asset of one scope isn't in another, so the app goes back to the list, as on a reload of the content
                    const [section, id] = window.location.hash.slice(1).split("/");
                    if (id != null) {
                        navigation.navigate(section, "navigation");
                    }
                });
            }}
            recent={recentScopeIds.filter((id) => id !== scopeId).map((id) => [findScope(id).site, findScope(id).language])}
            open={open}
            onOpenChange={setOpen}
        />
    );
}
