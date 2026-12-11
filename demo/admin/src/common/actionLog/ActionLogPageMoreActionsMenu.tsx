import { CrudMoreActionsMenu, useStackSwitchApi } from "@dextinity/admin";
import { Time } from "@dextinity/admin-icons";
import { FormattedMessage } from "react-intl";

/**
 * Opens the stack page named `action-log`.
 */
export function ActionLogPageMoreActionsMenu() {
    const stackSwitchApi = useStackSwitchApi();

    return (
        <CrudMoreActionsMenu
            overallActions={[
                {
                    label: <FormattedMessage id="dextinity.actionLogButton.title" defaultMessage="Action Log" />,
                    icon: <Time />,
                    onClick: () => stackSwitchApi.activatePage("action-log", "action-log"),
                },
            ]}
        />
    );
}
