import { Invisible } from "@dextinity/admin-icons";
import { styled } from "@mui/material/styles";
import { useIntl } from "react-intl";

import type { TableSettingTarget } from "./createTableSettings";

type Props = {
    target: TableSettingTarget;
};

export const HiddenIndicator = ({ target }: Props) => {
    const intl = useIntl();
    const label =
        target === "row"
            ? intl.formatMessage({ id: "dextinity.tableBlock.hiddenRow", defaultMessage: "Hidden row" })
            : intl.formatMessage({ id: "dextinity.tableBlock.hiddenColumn", defaultMessage: "Hidden column" });

    return <HiddenIcon color="action" titleAccess={label} />;
};

// Shows the icon above the drag button of the column header, which covers the whole header with `position: absolute`
const HiddenIcon = styled(Invisible)({
    position: "relative",
});
