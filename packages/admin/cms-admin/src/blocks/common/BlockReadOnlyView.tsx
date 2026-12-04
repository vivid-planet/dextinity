import { Typography } from "@mui/material";
import { styled } from "@mui/material/styles";

import { useBlockContext } from "../context/useBlockContext";
import { type BlockInterface, hasReadOnlyComponent, isPreviewContentImageRule, isPreviewContentTextRule } from "../types";
import { StackedImages } from "./blockRow/image/StackedImages";

type Props = {
    block: BlockInterface;
    state: unknown;
};

export const BlockReadOnlyView = ({ block, state }: Props) =>
    hasReadOnlyComponent(block) ? <block.ReadOnlyComponent state={state} /> : <PreviewContentView block={block} state={state} />;

const PreviewContentView = ({ block, state }: Props) => {
    const context = useBlockContext();
    const previewContent = block.previewContent(state, context);
    const images = previewContent.filter(isPreviewContentImageRule);
    const text = previewContent
        .filter(isPreviewContentTextRule)
        .map(({ content }) => content)
        .filter((content) => content !== "")
        .join(" ");

    return (
        <Root>
            {images.length > 0 && (
                <ImageContainer>
                    <StackedImages images={images} />
                </ImageContainer>
            )}
            {text.length > 0 && (
                <Typography variant="body2" noWrap>
                    {text}
                </Typography>
            )}
        </Root>
    );
};

const Root = styled("div")(({ theme }) => ({
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    minWidth: 0,
}));

const ImageContainer = styled("div")({
    flexShrink: 0,
    width: 36,
    height: 36,
});
