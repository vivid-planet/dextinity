import { useMemo } from "react";

import { useContentScope } from "../../contentScope/Provider";
import type { BlockInterface } from "../types";
import { useBlocksConfig } from "./BlocksConfigContext";

interface BlocksForContentScope {
    supportedBlocks: Record<string, BlockInterface>;
    blocksShownInAddList: Record<string, BlockInterface>;
}

export function useBlocksForContentScope(blocks: Record<string, BlockInterface>): BlocksForContentScope {
    const { scope } = useContentScope();
    const { isBlockSupported, isBlockShownInAddList } = useBlocksConfig();

    return useMemo(() => {
        const supportedEntries = Object.entries(blocks).filter(([, block]) => isBlockSupported?.(block, scope) ?? true);
        const shownInAddListEntries = supportedEntries.filter(([, block]) => isBlockShownInAddList?.(block, scope) ?? true);

        return {
            supportedBlocks: Object.fromEntries(supportedEntries),
            blocksShownInAddList: Object.fromEntries(shownInAddListEntries),
        };
    }, [blocks, scope, isBlockSupported, isBlockShownInAddList]);
}
