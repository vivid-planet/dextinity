import { CrudMoreActionsMenu } from "@dextinity/admin";
import { Time } from "@dextinity/admin-icons";
import { ActionLogDialog, type ContentScope } from "@dextinity/cms-admin";
import { useState } from "react";
import { FormattedMessage } from "react-intl";

interface ActionLogMoreActionsMenuProps {
    entityId: string;
    entity: string;
    name?: string;
    scope?: ContentScope;
}

export function ActionLogMoreActionsMenu({ entityId, entity, name, scope }: ActionLogMoreActionsMenuProps) {
    const [isActionLogOpen, setIsActionLogOpen] = useState(false);

    return (
        <>
            <CrudMoreActionsMenu
                overallActions={[
                    {
                        label: <FormattedMessage id="dextinity.actionLogButton.title" defaultMessage="Action Log" />,
                        icon: <Time />,
                        onClick: () => setIsActionLogOpen(true),
                    },
                ]}
            />
            <ActionLogDialog
                entity={entity}
                entityId={entityId}
                name={name}
                scope={scope}
                open={isActionLogOpen}
                onClose={() => setIsActionLogOpen(false)}
            />
        </>
    );
}
