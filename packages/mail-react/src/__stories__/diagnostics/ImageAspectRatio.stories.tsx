import type { Meta, StoryObj } from "@storybook/react-vite";
import type { PropsWithChildren } from "react";

import { MjmlImage } from "../../components/image/MjmlImage.js";
import { MjmlSection } from "../../components/section/MjmlSection.js";
import { MjmlText } from "../../components/text/MjmlText.js";
import { MjmlColumn, MjmlSpacer } from "../../index.js";
import { createTheme } from "../../theme/createTheme.js";
import { getDefaultFromResponsiveValue } from "../../theme/responsiveValue.js";

const config: Meta = {
    title: "Diagnostics/Image Aspect Ratio",
    tags: ["!manifest"],
};

export default config;

const theme = createTheme({
    text: {
        defaultVariant: "body",
        variants: {
            title: { fontSize: "28px", lineHeight: "34px", fontWeight: "bold" },
            heading: { fontSize: "18px", lineHeight: "24px", fontWeight: "bold" },
            body: { fontSize: "14px", lineHeight: "20px" },
        },
    },
});

const COLUMN_GAP = 20;
const FULL_WIDTH_IMAGE_HEIGHT = 300;
const HALF_COLUMN_IMAGE_HEIGHT = 180;

const sectionIndent = getDefaultFromResponsiveValue(theme.sizes.contentIndentation);
const sectionInnerWidth = theme.sizes.bodyWidth - 2 * sectionIndent;
const halfColumnWidth = (sectionInnerWidth - COLUMN_GAP) / 2;

function getRetinaImageUrl(seed: string, width: number, height: number): string {
    return `https://picsum.photos/seed/${seed}/${width * 2}/${height * 2}`;
}

function Description({ heading, children }: PropsWithChildren<{ heading: string }>) {
    return (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlSpacer height={30} />
                <MjmlText variant="heading" bottomSpacing>
                    {heading}
                </MjmlText>
                <MjmlText>{children}</MjmlText>
                <MjmlSpacer height={16} />
            </MjmlColumn>
        </MjmlSection>
    );
}

export const Default: StoryObj = {
    parameters: { theme },
    render: () => (
        <>
            <MjmlSection indent>
                <MjmlColumn>
                    <MjmlSpacer height={30} />
                    <MjmlText variant="title" bottomSpacing>
                        Image Aspect Ratio
                    </MjmlText>
                    <MjmlText>
                        Open this mail in Outlook.com, in a window wider than the mail, where the part that shows the mail is narrower than the mail.
                        Every image must keep its aspect ratio.
                    </MjmlText>
                </MjmlColumn>
            </MjmlSection>

            <Description heading="Full-width image">The image is as wide as the mail.</Description>
            <MjmlSection>
                <MjmlColumn>
                    <MjmlImage
                        src={getRetinaImageUrl("narrow-pane-full-width", theme.sizes.bodyWidth, FULL_WIDTH_IMAGE_HEIGHT)}
                        alt="A landscape"
                        width={theme.sizes.bodyWidth}
                        height={FULL_WIDTH_IMAGE_HEIGHT}
                    />
                </MjmlColumn>
            </MjmlSection>

            <Description heading="Full-width image with border radius">Classic Outlook shows this image as a VML shape.</Description>
            <MjmlSection>
                <MjmlColumn>
                    <MjmlImage
                        src={getRetinaImageUrl("narrow-pane-rounded", theme.sizes.bodyWidth, FULL_WIDTH_IMAGE_HEIGHT)}
                        alt="A city"
                        width={theme.sizes.bodyWidth}
                        height={FULL_WIDTH_IMAGE_HEIGHT}
                        borderRadius={20}
                    />
                </MjmlColumn>
            </MjmlSection>

            <Description heading="Two columns">Each image is as wide as its column.</Description>
            <MjmlSection indent>
                <MjmlColumn paddingRight={COLUMN_GAP / 2}>
                    <MjmlImage
                        src={getRetinaImageUrl("narrow-pane-left", halfColumnWidth, HALF_COLUMN_IMAGE_HEIGHT)}
                        alt="A forest"
                        width={halfColumnWidth}
                        height={HALF_COLUMN_IMAGE_HEIGHT}
                    />
                </MjmlColumn>
                <MjmlColumn paddingLeft={COLUMN_GAP / 2}>
                    <MjmlImage
                        src={getRetinaImageUrl("narrow-pane-right", halfColumnWidth, HALF_COLUMN_IMAGE_HEIGHT)}
                        alt="A lake"
                        width={halfColumnWidth}
                        height={HALF_COLUMN_IMAGE_HEIGHT}
                    />
                </MjmlColumn>
            </MjmlSection>

            <Description heading="Height that does not match the source">
                The source image is square, but the height is half the width. The image shows the aspect ratio of the source.
            </Description>
            <MjmlSection>
                <MjmlColumn>
                    <MjmlImage
                        src={getRetinaImageUrl("narrow-pane-square", theme.sizes.bodyWidth, theme.sizes.bodyWidth)}
                        alt="A square image"
                        width={theme.sizes.bodyWidth}
                        height={FULL_WIDTH_IMAGE_HEIGHT}
                    />
                </MjmlColumn>
            </MjmlSection>

            <Description heading="Image that does not load">
                The source does not exist. The mail must keep the space of the image, as it does when the client blocks images.
            </Description>
            <MjmlSection>
                <MjmlColumn>
                    <MjmlImage
                        src="https://images.example.invalid/missing.jpg"
                        alt="An image that does not load"
                        width={theme.sizes.bodyWidth}
                        height={FULL_WIDTH_IMAGE_HEIGHT}
                    />
                </MjmlColumn>
            </MjmlSection>

            <MjmlSection indent>
                <MjmlColumn>
                    <MjmlSpacer height={30} />
                </MjmlColumn>
            </MjmlSection>
        </>
    ),
};
