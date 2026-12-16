import type { PropsWithChildren } from "react";

import { DamScopeContext } from "./DamScopeContext";
import { useDamScopeFromContentScope } from "./useDamScope";

export function DamScopeProvider({ children }: PropsWithChildren) {
    const damScope = useDamScopeFromContentScope();

    return <DamScopeContext.Provider value={damScope}>{children}</DamScopeContext.Provider>;
}
