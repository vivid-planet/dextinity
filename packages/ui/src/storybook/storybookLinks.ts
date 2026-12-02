import { NAVIGATE_URL } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";

const storybookPathPattern = /^\/?\?path=\/(docs|story)\/([^&#]+)(.*)$/;

/**
 * Turns a link to a page of this Storybook, written with the id of the standalone Storybook, e.g.
 * `?path=/docs/building-blocks-form-fields-field--docs`, into the path Storybook's UI navigates to. In the combined Storybook,
 * which shows this one as a ref, the id gets the ref's prefix, e.g. `/docs/@dextinity/ui_building-blocks-form-fields-field--docs`.
 * Returns `null` for any other link.
 */
export function storybookPathOfLink(href: string, refId = currentRefId()): string | null {
    const match = href.match(storybookPathPattern);
    if (match == null) {
        return null;
    }
    const [, viewMode, id, rest] = match;
    const refPrefix = refId == null ? "" : `${refId}_`;
    return `?path=/${viewMode}/${id.startsWith(refPrefix) ? id : `${refPrefix}${id}`}${rest}`;
}

function currentRefId() {
    return new URLSearchParams(window.location.search).get("refId");
}

function followStorybookLink(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
    }
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (anchor == null || !["", "_self", "_top"].includes(anchor.getAttribute("target") ?? "")) {
        return;
    }
    const path = storybookPathOfLink(anchor.getAttribute("href") ?? "");
    if (path == null) {
        return;
    }
    // Before Storybook's own handler of MDX links, which would navigate to the id without the ref's prefix
    event.preventDefault();
    event.stopPropagation();
    addons.getChannel().emit(NAVIGATE_URL, path);
}

/**
 * Makes every link to a page of this Storybook (`?path=/docs/<id>` or `?path=/story/<id>`) work in the standalone Storybook and
 * in the combined one, wherever it is written: MDX, a story's JSDoc, or a component's `href`.
 */
export function followStorybookLinks() {
    window.addEventListener("click", followStorybookLink, { capture: true });
}
