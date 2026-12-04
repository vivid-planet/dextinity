import { Tooltip } from "@dextinity/admin";
import { Invisible } from "@dextinity/admin-icons";
import { useIntl } from "react-intl";

type Props = {
    hiddenItem: "row" | "column";
};

export const HiddenIndicator = ({ hiddenItem }: Props) => {
    const intl = useIntl();
    const label =
        hiddenItem === "row"
            ? intl.formatMessage({ id: "dextinity.tableBlock.hiddenRow", defaultMessage: "Hidden row" })
            : intl.formatMessage({ id: "dextinity.tableBlock.hiddenColumn", defaultMessage: "Hidden column" });

    return (
        <Tooltip title={label}>
            <Invisible color="action" titleAccess={label} sx={{ position: "relative" }} />
        </Tooltip>
    );
};
