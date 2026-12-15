import type { AiModeOpenedPageState, AiModeToolHelpers, AiModeToolsetsStore } from "./AiModeToolsets";

type Pathname = {
    get: () => string;
    subscribe: (listener: () => void) => () => void;
};

function getToolNames(store: AiModeToolsetsStore) {
    return store.getTools().map(({ name }) => name);
}

/**
 * Resolves with whether `isOpen` returned true, and, with a quiet period, no toolset changed for that long since, before
 * the timeout.
 */
function waitUntilOpen({
    store,
    pathname,
    isOpen,
    quietPeriodMs,
    timeoutMs,
}: {
    store: AiModeToolsetsStore;
    pathname: Pathname;
    isOpen: (state: AiModeOpenedPageState) => boolean;
    quietPeriodMs?: number;
    timeoutMs: number;
}) {
    return new Promise<boolean>((resolve) => {
        let hasOpened = false;
        let quietPeriodTimeout: number | undefined;

        const finish = (isSettled: boolean) => {
            unsubscribeToolsets();
            unsubscribePathname();
            window.clearTimeout(timeout);
            window.clearTimeout(quietPeriodTimeout);
            resolve(isSettled);
        };

        const startQuietPeriod = () => {
            window.clearTimeout(quietPeriodTimeout);
            quietPeriodTimeout = window.setTimeout(() => finish(true), quietPeriodMs);
        };

        const check = () => {
            if (hasOpened) {
                startQuietPeriod();
                return;
            }
            if (!isOpen({ toolsets: store.getToolsets(), pathname: pathname.get() })) {
                return;
            }
            hasOpened = true;
            if (quietPeriodMs === undefined) {
                finish(true);
            } else {
                startQuietPeriod();
            }
        };

        const unsubscribeToolsets = store.subscribe(check);
        const unsubscribePathname = pathname.subscribe(check);
        // A page that keeps changing its toolsets counts as open once the route has changed.
        const timeout = window.setTimeout(() => finish(hasOpened), timeoutMs);
        check();
    });
}

/**
 * Creates `waitForOpenedPage` for one tool call. Create it before the tool's handler runs, to tell which tools the page
 * that was open had.
 */
export function createWaitForOpenedPage({
    store,
    pathname,
    timeoutMs,
}: {
    store: AiModeToolsetsStore;
    pathname: Pathname;
    timeoutMs: number;
}): AiModeToolHelpers["waitForOpenedPage"] {
    const toolNamesBeforeCall = getToolNames(store);

    return async ({ result, isOpen, quietPeriodMs }) => {
        const hasOpened = await waitUntilOpen({ store, pathname, isOpen, quietPeriodMs, timeoutMs });

        const toolNames = getToolNames(store);
        const addedTools = toolNames.filter((name) => !toolNamesBeforeCall.includes(name));
        const removedTools = toolNamesBeforeCall.filter((name) => !toolNames.includes(name));

        return [
            result,
            hasOpened
                ? null
                : `The admin didn't show it within ${timeoutMs / 1000} seconds. The page may offer no tools of its own, still be loading, or a dialog may be open, e.g. one that asks the user whether to discard unsaved changes.`,
            addedTools.length === 0 && removedTools.length === 0 ? "The tools stay the same." : null,
            addedTools.length > 0 ? `These tools are available now: ${addedTools.join(", ")}.` : null,
            removedTools.length > 0 ? `The tools of the page that was open before are gone, so don't call them: ${removedTools.join(", ")}.` : null,
        ]
            .filter((sentence) => sentence !== null)
            .join(" ");
    };
}
