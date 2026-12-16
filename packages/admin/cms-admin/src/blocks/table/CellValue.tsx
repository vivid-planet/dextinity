import { alpha, css, styled } from "@mui/material/styles";

import { useTableBlockContext } from "./TableBlockContext";

type Props = {
    highlighted: boolean;
    isTemporarilyHighlighted?: boolean;
    value: unknown;
};

export const CellValue = ({ highlighted, isTemporarilyHighlighted, value }: Props) => {
    const { RichTextBlock } = useTableBlockContext();

    return (
        <CellValueContainer $highlighted={highlighted} $isTemporarilyHighlighted={isTemporarilyHighlighted}>
            <RteContentWrapper>
                <RteContent>
                    <RichTextBlock.ReadOnlyComponent state={value} />
                </RteContent>
            </RteContentWrapper>
        </CellValueContainer>
    );
};

const CellValueContainer = styled("div")<{ $highlighted: boolean; $isTemporarilyHighlighted?: boolean }>(
    ({ $highlighted, $isTemporarilyHighlighted, theme }) => ({
        position: "relative",
        backgroundColor: $highlighted ? theme.palette.grey[50] : "transparent",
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

// The admin isn't rendered on the server, so the selectors Emotion warns about for server-side rendering are safe.
const RteContentWrapper = styled("div")(
    ({ theme }) => css`
        overflow: hidden;
        height: 100%;
        display: flex;
        flex-direction: column;
        padding-top: ${theme.spacing(1)};
        padding-bottom: ${theme.spacing(1)};
        /* The data grid sets a line height as tall as the row, which cell content inherits. */
        line-height: normal;

        .DextinityAdminRteBlockElement-root:first-child /* emotion-disable-server-rendering-unsafe-selector-warning-please-do-not-use-this-the-warning-exists-for-a-reason */,
        .MuiTypography-root:first-child /* emotion-disable-server-rendering-unsafe-selector-warning-please-do-not-use-this-the-warning-exists-for-a-reason */ {
            margin-top: 0;
        }

        .DextinityAdminRteBlockElement-root:last-child,
        .MuiTypography-root:last-child {
            margin-bottom: 0;
        }
    `,
);

const RteContent = styled("div")({
    marginTop: "auto",
    marginBottom: "auto",
    pointerEvents: "none",
});
