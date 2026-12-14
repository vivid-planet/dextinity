import type { AiModeToolHelpers, AiModeToolsetsStore } from "./AiModeToolsets";

function getToolNames(store: AiModeToolsetsStore) {
    return store.getTools().map(({ name }) => name);
}

function waitUntil(store: AiModeToolsetsStore, isDone: () => boolean, timeoutMs: number) {
    if (isDone()) {
        return Promise.resolve(true);
    }
    return new Promise<boolean>((resolve) => {
        const finish = (hasFinished: boolean) => {
            unsubscribe();
            window.clearTimeout(timeout);
            resolve(hasFinished);
        };
        const unsubscribe = store.subscribe(() => {
            if (isDone()) {
                finish(true);
            }
        });
        const timeout = window.setTimeout(() => finish(false), timeoutMs);
    });
}

function describeToolChanges({ addedTools, removedTools }: { addedTools: string[]; removedTools: string[] }) {
    if (addedTools.length === 0 && removedTools.length === 0) {
        return "The tools stay the same.";
    }
    return [
        addedTools.length > 0 ? `These tools are available now: ${addedTools.join(", ")}.` : null,
        removedTools.length > 0 ? `The tools of the page that was open before are gone, so don't call them: ${removedTools.join(", ")}.` : null,
    ]
        .filter((sentence) => sentence !== null)
        .join(" ");
}

/**
 * Creates `waitForOpenedPage` for one tool call. Create it before the tool's handler runs, as a page the tool opens can
 * register its toolset before the handler returns.
 */
export function createWaitForOpenedPage(store: AiModeToolsetsStore, { timeoutMs }: { timeoutMs: number }): AiModeToolHelpers["waitForOpenedPage"] {
    const isMountedSinceCall = store.markMountedToolsets();
    const toolNamesBeforeCall = getToolNames(store);

    return async ({ result, isOpen = (toolsets) => toolsets.some((toolset) => isMountedSinceCall(toolset) && (toolset.tools ?? []).length > 0) }) => {
        const hasOpened = await waitUntil(store, () => isOpen(store.getToolsets()), timeoutMs);

        const toolNames = getToolNames(store);
        const toolChanges = describeToolChanges({
            addedTools: toolNames.filter((name) => !toolNamesBeforeCall.includes(name)),
            removedTools: toolNamesBeforeCall.filter((name) => !toolNames.includes(name)),
        });

        if (!hasOpened) {
            throw new Error(
                `${result} But the page didn't register its tools within ${timeoutMs / 1000} seconds: it may still be loading, offer no tools to the AI Mode, ` +
                    `or the user decided to stay on a page with unsaved changes. ${toolChanges} Check the context's 'toolsets' for which page is open before you use its tools.`,
            );
        }
        return `${result} ${toolChanges}`;
    };
}
