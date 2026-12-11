import { CookieSafeYouTubeVideoBlock } from "@src/common/blocks/CookieSafeYouTubeVideoBlock";
import { createPixelImage } from "@src/storybook/blockFixtures";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta: Meta<typeof CookieSafeYouTubeVideoBlock> = {
    title: "Blocks/Common/CookieSafeYouTubeVideoBlock",
    component: CookieSafeYouTubeVideoBlock,
    args: {
        data: {
            youtubeIdentifier: "M7lc1UVf-VE",
            autoplay: null,
            showControls: true,
            loop: null,
            isDecorative: null,
            previewImage: createPixelImage({ seed: "youtube" }),
        },
    },
};

export default meta;
type Story = StoryObj<typeof CookieSafeYouTubeVideoBlock>;

export const Default: Story = {};

export const WithoutConsent: Story = {
    parameters: { consentedCookies: [] },
};
