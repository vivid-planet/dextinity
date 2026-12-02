import { NAVIGATE_URL } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";

/** In the combined Storybook, adds the ref's prefix to links like `?path=/docs/<id>`, which use the standalone id. */
export function followStorybookLinksInRef() {
    const refId = new URLSearchParams(window.location.search).get("refId");
    if (refId == null) {
        return;
    }
    window.addEventListener(
        "click",
        (event) => {
            if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
                return;
            }
            const href = event.target instanceof Element ? event.target.closest("a")?.getAttribute("href") : null;
            const path = href?.replace(/^\/?\?path=\/(docs|story)\//, (_, viewMode) => `?path=/${viewMode}/${refId}_`);
            if (path == null || path === href) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            addons.getChannel().emit(NAVIGATE_URL, path);
        },
        { capture: true },
    );
}
