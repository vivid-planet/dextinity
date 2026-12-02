import { useStackApi } from "@dextinity/admin";
import { useCallback } from "react";

import type { GQLChangeDependentsFileFragment } from "./ChangeDependentsFile.fragment.generated";

export function useDamFileEditUrl() {
    const stackApi = useStackApi();
    const damRootUrl = stackApi?.breadCrumbs[0]?.url ?? "";

    return useCallback(
        (file: Pick<GQLChangeDependentsFileFragment, "id" | "folder">) => {
            const folderPath = file.folder ? [...file.folder.parents.map((parent) => parent.id), file.folder.id].flatMap((id) => [id, "folder"]) : [];
            return `${damRootUrl}/${[...folderPath, file.id, "edit", "form", "dependents"].join("/")}`;
        },
        [damRootUrl],
    );
}
