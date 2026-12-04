import { alpha, styled, type SxProps, type Theme } from "@mui/material/styles";

import { BlockReadOnlyView } from "../common/BlockReadOnlyView";
import { useTableBlockContext } from "./TableBlockContext";

type Props = {
    highlighted: boolean;
    isInHiddenRowOrColumn?: boolean;
    isTemporarilyHighlighted?: boolean;
    value: unknown;
    sx?: SxProps<Theme>;
};

export const CellValue = ({ highlighted, isInHiddenRowOrColumn, isTemporarilyHighlighted, value, sx }: Props) => {
    const { CellBlock } = useTableBlockContext();

    return (
        <CellValueContainer
            $highlighted={highlighted}
            $isInHiddenRowOrColumn={isInHiddenRowOrColumn}
            $isTemporarilyHighlighted={isTemporarilyHighlighted}
            sx={sx}
        >
            <CellContentWrapper $isInHiddenRowOrColumn={isInHiddenRowOrColumn}>
                <CellContent>
                    <BlockReadOnlyView block={CellBlock} state={value} />
                </CellContent>
            </CellContentWrapper>
        </CellValueContainer>
    );
};

const CellValueContainer = styled("div")<{ $highlighted: boolean; $isInHiddenRowOrColumn?: boolean; $isTemporarilyHighlighted?: boolean }>(
    ({ $highlighted, $isInHiddenRowOrColumn, $isTemporarilyHighlighted, theme }) => ({
        position: "relative",
        backgroundColor: $highlighted ? theme.palette.grey[50] : "transparent",
        backgroundImage: $isInHiddenRowOrColumn
            ? `repeating-linear-gradient(-45deg, ${theme.palette.grey[100]} 0, ${theme.palette.grey[100]} 2px, transparent 2px, transparent 8px)`
            : "none",
        marginLeft: theme.spacing(-2),
        marginRight: theme.spacing(-2),
        paddingLeft: theme.spacing(2),
        paddingRight: theme.spacing(2),
        height: "100%",

        "&:after": {
            content: "''",
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: alpha(theme.palette.primary.dark, 0.4),
            opacity: $isTemporarilyHighlighted ? 1 : 0,
            transition: "opacity 1s ease-in-out",
            pointerEvents: "none",
        },
    }),
);

const CellContentWrapper = styled("div")<{ $isInHiddenRowOrColumn?: boolean }>(({ $isInHiddenRowOrColumn, theme }) => ({
    opacity: $isInHiddenRowOrColumn ? theme.palette.action.disabledOpacity : 1,
    overflow: "hidden",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    // The data grid sets a line height as tall as the row, which cell content inherits.
    lineHeight: "normal",

    ".DextinityAdminRteBlockElement-root:first-child, .MuiTypography-root:first-child": {
        marginTop: 0,
    },

    ".DextinityAdminRteBlockElement-root:last-child, .MuiTypography-root:last-child": {
        marginBottom: 0,
    },
}));

const CellContent = styled("div")({
    marginTop: "auto",
    marginBottom: "auto",
    pointerEvents: "none",
});
