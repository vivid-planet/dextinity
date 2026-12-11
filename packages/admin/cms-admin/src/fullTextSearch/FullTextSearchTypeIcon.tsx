import { Document } from "@dextinity/admin-icons";
import type { SvgIconProps } from "@mui/material";

import { useDextinityConfig } from "../config/DextinityConfigContext";
import { useEntityMetaConfig } from "../entities/entityMetaConfig";
import type { FullTextSearchType } from "./useFullTextSearchTypes";

interface FullTextSearchTypeIconProps extends SvgIconProps {
    searchType: Pick<FullTextSearchType, "type" | "entityName">;
}

export function FullTextSearchTypeIcon({ searchType: { type, entityName }, ...iconProps }: FullTextSearchTypeIconProps) {
    const entityMetaConfig = useEntityMetaConfig();
    const { pageTree } = useDextinityConfig();
    const Icon = entityMetaConfig[type]?.icon ?? pageTree?.documentTypes[type]?.menuIcon ?? entityMetaConfig[entityName]?.icon ?? Document;

    return <Icon {...iconProps} />;
}
