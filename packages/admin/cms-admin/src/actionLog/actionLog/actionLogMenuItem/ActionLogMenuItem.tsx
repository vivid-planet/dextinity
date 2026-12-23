import { CrudMoreActionsMenuContext, CrudMoreActionsMenuItem, useStackSwitchApi } from "@dextinity/admin";
import { Time } from "@dextinity/admin-icons";
import { ListItemIcon, ListItemText } from "@mui/material";
import { useContext } from "react";
import { FormattedMessage } from "react-intl";

import { type OpenActionLogDialogOptions, useActionLogDialog } from "./ActionLogDialogProvider";

export type ActionLogMenuItemProps =
    | {
          /**
           * `"page"` activates the stack page named `action-log` of the surrounding `StackSwitch`, for instance a page
           * with an `ActionLogsGrid`.
           */
          openIn: "page";
      }
    | ({
          /**
           * `"dialog"` opens the versions of the entity in a dialog. Requires an `ActionLogDialogProvider` above the
           * menu.
           */
          openIn: "dialog";
      } & OpenActionLogDialogOptions);

/**
 * A menu item for the `overallActions` of a `CrudMoreActionsMenu`. Like the other overall actions, it is disabled
 * while rows are selected.
 */
export function ActionLogMenuItem(props: ActionLogMenuItemProps) {
    const stackSwitchApi = useStackSwitchApi();
    const { openActionLogDialog } = useActionLogDialog();
    const { selectionSize } = useContext(CrudMoreActionsMenuContext);

    const handleClick = () => {
        if (props.openIn === "page") {
            stackSwitchApi.activatePage("action-log", "action-log");
        } else {
            const { openIn, ...options } = props;
            openActionLogDialog(options);
        }
    };

    return (
        <CrudMoreActionsMenuItem onClick={handleClick} disabled={selectionSize > 0}>
            <ListItemIcon>
                <Time />
            </ListItemIcon>
            <ListItemText primary={<FormattedMessage id="dextinity.actionLogButton.title" defaultMessage="Action Log" />} />
        </CrudMoreActionsMenuItem>
    );
}
