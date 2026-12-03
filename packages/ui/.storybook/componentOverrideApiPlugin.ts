import type { Plugin } from "vite";

import { componentOverrideApiOf } from "./componentOverrideApi";
import { metaNameOf, parseStoryFile } from "./storyFile";

/**
 * Adds `parameters.componentSlots` to the meta of each story file whose `meta.component` has slots, for the slot table on its docs
 * page.
 */
export function componentOverrideApiPlugin(): Plugin {
    const storyFilesBySourceFile = new Map<string, Set<string>>();
    return {
        name: "dextinity-ui-component-override-api",
        enforce: "pre",
        transform(code, id) {
            if (!id.endsWith(".stories.tsx")) {
                return undefined;
            }
            const metaName = metaNameOf(parseStoryFile(code, id));
            const overrideApi = componentOverrideApiOf(id);
            if (metaName === undefined || overrideApi === undefined) {
                return undefined;
            }
            for (const sourceFile of overrideApi.sourceFiles) {
                storyFilesBySourceFile.set(sourceFile, (storyFilesBySourceFile.get(sourceFile) ?? new Set()).add(id));
            }
            if (overrideApi.slots.length === 0) {
                return undefined;
            }
            const parameters = `${metaName}.parameters`;
            return { code: `${code}\n${parameters} = { ...${parameters}, componentSlots: ${JSON.stringify(overrideApi.slots)} };`, map: null };
        },
        // Vite only soft-invalidates a story file when a file it imports changes, which reuses the old transform result
        handleHotUpdate({ file, server, modules }) {
            const storyModules = [...(storyFilesBySourceFile.get(file) ?? [])].flatMap((storyFile) => [
                ...(server.moduleGraph.getModulesByFile(storyFile) ?? []),
            ]);
            for (const storyModule of storyModules) {
                server.moduleGraph.invalidateModule(storyModule);
            }
            return storyModules.length > 0 ? [...modules, ...storyModules] : undefined;
        },
    };
}
