import {
    type AiContentAltTextPrefixLabels,
    DamVideoBlock,
    OneOfBlock,
    PreviewSkeleton,
    type PropsWithData,
    type SupportedBlocks,
    VimeoVideoBlock,
    withPreview,
} from "@dextinity/site-nextjs";
import type { MediaBlockData } from "@src/blocks.generated";
import { DamImageBlock } from "@src/common/blocks/DamImageBlock";
import { useIntl } from "react-intl";

import { PlayPauseButton } from "../helpers/PlayPauseButton";
import { useAiContentAltTextPrefixLabels } from "../helpers/useAiContentAltTextPrefixLabels";
import { CookieSafeYouTubeVideoBlock } from "./CookieSafeYouTubeVideoBlock";

const getSupportedBlocks = (
    sizes: string,
    aspectRatio: string,
    aiContentAltTextPrefixLabels: AiContentAltTextPrefixLabels,
    playButtonAriaLabel: string,
    fill?: boolean,
): SupportedBlocks => {
    return {
        image: (data) => <DamImageBlock data={data} sizes={sizes} aspectRatio={aspectRatio} fill={fill} />,
        damVideo: (data) => (
            <DamVideoBlock
                data={data}
                previewImageSizes={sizes}
                aspectRatio={aspectRatio}
                fill={fill}
                playPauseButton={PlayPauseButton}
                playButtonAriaLabel={playButtonAriaLabel}
                aiContentAltTextPrefixLabels={aiContentAltTextPrefixLabels}
            />
        ),
        youTubeVideo: (data) => (
            <CookieSafeYouTubeVideoBlock
                data={data}
                previewImageSizes={sizes}
                aspectRatio={aspectRatio}
                fill={fill}
                playPauseButton={PlayPauseButton}
                playButtonAriaLabel={playButtonAriaLabel}
            />
        ),
        vimeoVideo: (data) => (
            <VimeoVideoBlock
                data={data}
                previewImageSizes={sizes}
                aspectRatio={aspectRatio}
                fill={fill}
                playPauseButton={PlayPauseButton}
                playButtonAriaLabel={playButtonAriaLabel}
            />
        ),
    };
};

interface MediaBlockProps extends PropsWithData<MediaBlockData> {
    sizes?: string;
    aspectRatio: string;
    fill?: boolean;
}

export const MediaBlock = withPreview(
    ({ data, sizes = "100vw", aspectRatio, fill }: MediaBlockProps) => {
        const intl = useIntl();
        const aiContentAltTextPrefixLabels = useAiContentAltTextPrefixLabels();
        const playButtonAriaLabel = intl.formatMessage({ id: "mediaBlock.playVideo", defaultMessage: "Play video" });

        return (
            <PreviewSkeleton type="media" hasContent={Boolean(data)}>
                <OneOfBlock
                    data={data}
                    supportedBlocks={getSupportedBlocks(sizes, aspectRatio, aiContentAltTextPrefixLabels, playButtonAriaLabel, fill)}
                />
            </PreviewSkeleton>
        );
    },
    { label: "Media" },
);
