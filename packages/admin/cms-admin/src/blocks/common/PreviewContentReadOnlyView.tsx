import { Typography } from "@mui/material";
import { styled } from "@mui/material/styles";

import { useBlockContext } from "../context/useBlockContext";
import { type BlockInterface, isPreviewContentImageRule, isPreviewContentTextRule } from "../types";

type Props = {
    block: BlockInterface;
    state: unknown;
};

export const PreviewContentReadOnlyView = ({ block, state }: Props) => {
    const context = useBlockContext();
    const previewContent = block.previewContent(state, context);
    const images = previewContent.filter(isPreviewContentImageRule);
    const texts = previewContent.filter(isPreviewContentTextRule).filter(({ content }) => content !== "");

    return (
        <Root>
            {images.map((image, index) => (
                <Thumbnail key={index} src={image.content.src} alt="" />
            ))}
            {texts.length > 0 && (
                <Texts>
                    {texts.map((text, index) => (
                        <Typography key={index} variant="body2" noWrap>
                            {text.content}
                        </Typography>
                    ))}
                </Texts>
            )}
        </Root>
    );
};

const sizeFittingTableGridRow = 36;

const Root = styled("div")(({ theme }) => ({
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
}));

const Thumbnail = styled("img")({
    display: "block",
    flexShrink: 0,
    width: sizeFittingTableGridRow,
    height: sizeFittingTableGridRow,
    objectFit: "contain",
});

const Texts = styled("div")({
    minWidth: 0,
});
