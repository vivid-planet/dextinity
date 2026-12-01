import { capitalCase } from "change-case";
import { type ReactNode, useCallback } from "react";

import { useDextinityConfig } from "../config/DextinityConfigContext";
import { useEntityMetaConfig } from "../entities/entityMetaConfig";

export function useFullTextSearchTypeLabel(): (options: { type: string; entityName: string }) => ReactNode {
    const entityMetaConfig = useEntityMetaConfig();
    const { pageTree } = useDextinityConfig();

    return useCallback(
        ({ type, entityName }) =>
            entityMetaConfig[type]?.displayName ??
            pageTree?.documentTypes[type]?.displayName ??
            entityMetaConfig[entityName]?.displayName ??
            capitalCase(type),
        [entityMetaConfig, pageTree],
    );
}
