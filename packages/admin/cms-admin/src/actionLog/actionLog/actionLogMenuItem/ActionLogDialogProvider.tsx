import { createContext, type PropsWithChildren, useCallback, useContext, useMemo, useState } from "react";

import type { ContentScope } from "../../../contentScope/Provider";
import { ActionLogDialog } from "../actionLogDialog/ActionLogDialog";

export type ActionLogDialogEntity = {
    /**
     * Class name of the logged entity, for instance `"News"`.
     */
    entity: string;
    entityId: string;
    /**
     * Latest name of the entity, displayed in the dialog title.
     */
    name?: string;
    /**
     * Scope of the entity. Defaults to the current content scope.
     */
    scope?: ContentScope;
};

type ActionLogDialogContextValue = {
    openActionLogDialog: (entity: ActionLogDialogEntity) => void;
};

const ActionLogDialogContext = createContext<ActionLogDialogContextValue>({
    openActionLogDialog: () => {
        throw new Error('`ActionLogMenuItem` with `openIn="dialog"` must be used inside an `ActionLogDialogProvider`');
    },
});

/**
 * Renders the dialog that `ActionLogMenuItem` opens. The menu item can't render it itself, because a menu removes its
 * items when it closes.
 */
export function ActionLogDialogProvider({ children }: PropsWithChildren) {
    const [entity, setEntity] = useState<ActionLogDialogEntity>();
    const [open, setOpen] = useState(false);

    const openActionLogDialog = useCallback((entityToOpen: ActionLogDialogEntity) => {
        setEntity(entityToOpen);
        setOpen(true);
    }, []);

    const contextValue = useMemo(() => ({ openActionLogDialog }), [openActionLogDialog]);

    return (
        <ActionLogDialogContext.Provider value={contextValue}>
            {children}
            {entity && <ActionLogDialog {...entity} open={open} onClose={() => setOpen(false)} />}
        </ActionLogDialogContext.Provider>
    );
}

export function useActionLogDialog() {
    return useContext(ActionLogDialogContext);
}
