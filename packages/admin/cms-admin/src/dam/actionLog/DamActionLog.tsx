import { RouterTab, RouterTabs, Toolbar, ToolbarBackButton, ToolbarTitleItem } from "@dextinity/admin";
import type { ReactNode } from "react";
import { FormattedMessage } from "react-intl";

import { ActionLogsGrid } from "../../actionLog/actionLog/actionLogsGrid/ActionLogsGrid";
import { useDamScope } from "../config/useDamScope";

type DamActionLogProps = {
    contentScopeIndicator?: ReactNode;
};

function renderMediaAlternativeType(snapshot: Record<string, unknown>) {
    return typeof snapshot.type === "string" ? snapshot.type : undefined;
}

export function DamActionLog({ contentScopeIndicator }: DamActionLogProps) {
    const damScope = useDamScope();

    return (
        <>
            <Toolbar scopeIndicator={contentScopeIndicator}>
                <ToolbarBackButton />
                <ToolbarTitleItem>
                    <FormattedMessage id="dextinity.dam.actionLog.title" defaultMessage="Action Log" />
                </ToolbarTitleItem>
            </Toolbar>
            <RouterTabs>
                <RouterTab path="" label={<FormattedMessage id="dextinity.dam.actionLog.files" defaultMessage="Files" />}>
                    <ActionLogsGrid entity="DamFile" scope={damScope} />
                </RouterTab>
                <RouterTab path="/folders" label={<FormattedMessage id="dextinity.dam.actionLog.folders" defaultMessage="Folders" />}>
                    <ActionLogsGrid entity="DamFolder" scope={damScope} />
                </RouterTab>
                <RouterTab
                    path="/media-alternatives"
                    label={<FormattedMessage id="dextinity.dam.actionLog.mediaAlternatives" defaultMessage="Media alternatives" />}
                >
                    <ActionLogsGrid entity="DamMediaAlternative" scope={damScope} renderEntitySecondaryText={renderMediaAlternativeType} />
                </RouterTab>
            </RouterTabs>
        </>
    );
}
