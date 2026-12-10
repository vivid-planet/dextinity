import { Invisible } from "@dextinity/admin-icons";
import { styled } from "@mui/material/styles";
import { useIntl } from "react-intl";

export const HiddenIndicator = () => {
    const intl = useIntl();

    return <HiddenIcon color="action" titleAccess={intl.formatMessage({ id: "dextinity.tableBlock.hidden", defaultMessage: "Hidden" })} />;
};

// Shows the icon above the drag button of the column header, which covers the whole header with `position: absolute`
const HiddenIcon = styled(Invisible)({
    position: "relative",
});
