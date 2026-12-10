import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { PixelImageBlockData } from "../../blocks.generated";
import { VideoPreviewImage } from "./VideoPreviewImage";

const image = {} as PixelImageBlockData;
const renderImage = () => <img alt="" />;

const renderButton = (props: { playButtonAriaLabel?: string; icon?: ReactNode }) => {
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(
        <VideoPreviewImage onPlay={() => {}} image={image} aspectRatio="16x9" renderImage={renderImage} {...props} />,
    );
    const button = container.querySelector("button");
    if (!button) {
        throw new Error("Play button not rendered");
    }
    return button;
};

describe("VideoPreviewImage", () => {
    it("names the play button and hides the default icon from assistive technology", () => {
        const button = renderButton({});

        expect(button.getAttribute("aria-label")).toBe("Play video");
        expect(button.querySelector("[aria-label]")).toBeNull();
        expect(button.querySelector("span")?.getAttribute("aria-hidden")).toBe("true");
    });

    it("names the play button when a custom icon is passed", () => {
        const button = renderButton({ playButtonAriaLabel: "Video abspielen", icon: <svg /> });

        expect(button.getAttribute("aria-label")).toBe("Video abspielen");
    });
});
