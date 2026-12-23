import type { AiModeToolHelpers } from "./AiModeToolsets";

/** The helpers of a tool call, with a `waitForOpenedPage` that resolves with the tool's result right away. */
export function createTestToolHelpers(helpers: Partial<AiModeToolHelpers> = {}): AiModeToolHelpers {
    return {
        clearTextSelection: () => undefined,
        waitForOpenedPage: async ({ result }) => result,
        ...helpers,
    };
}
