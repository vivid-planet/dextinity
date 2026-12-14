import { type CSSProperties, useEffect, useRef, useState } from "react";

import { Default as SampleMailStory } from "../../__stories__/examples/SampleMail.stories.js";
import { MailPreview } from "./MailPreview.js";

const maxPreviewScale = 0.72;
const desktopViewportWidth = 600;
const mobileViewportWidth = 375;
const previewGapAtFullSize = 44;
const previewRowWidthAtFullSize = desktopViewportWidth + previewGapAtFullSize + mobileViewportWidth;

function useScaleToFitPreviewRow() {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(maxPreviewScale);

    useEffect(() => {
        const container = containerRef.current;
        if (container === null) {
            return;
        }
        const resizeObserver = new ResizeObserver(([entry]) => {
            setScale(Math.min(maxPreviewScale, entry.contentRect.width / previewRowWidthAtFullSize));
        });
        resizeObserver.observe(container);
        return () => resizeObserver.disconnect();
    }, []);

    return { containerRef, scale };
}

const narrowScreenMediaQuery = "(max-width: 599px)";

function useIsNarrowScreen() {
    const [isNarrowScreen, setIsNarrowScreen] = useState(() => window.matchMedia(narrowScreenMediaQuery).matches);

    useEffect(() => {
        const mediaQueryList = window.matchMedia(narrowScreenMediaQuery);
        const updateIsNarrowScreen = () => setIsNarrowScreen(mediaQueryList.matches);
        mediaQueryList.addEventListener("change", updateIsNarrowScreen);
        return () => mediaQueryList.removeEventListener("change", updateIsNarrowScreen);
    }, []);

    return isNarrowScreen;
}

const frameStyle: CSSProperties = {
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 12px 40px rgba(28, 26, 58, 0.18)",
};

const labelStyle: CSSProperties = {
    margin: "0 0 12px",
    fontFamily: "Nunito Sans, -apple-system, sans-serif",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#6b6b80",
};

export function SampleMailShowcase() {
    const { containerRef, scale } = useScaleToFitPreviewRow();
    const isNarrowScreen = useIsNarrowScreen();

    return (
        <div
            ref={containerRef}
            style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "center",
                gap: previewGapAtFullSize * scale,
                padding: "clamp(12px, 4%, 32px)",
                marginBlock: 32,
                marginInline: isNarrowScreen ? "calc(50% - 50vw)" : undefined,
                borderRadius: isNarrowScreen ? 0 : 24,
                background: "linear-gradient(135deg, #ECEBFE 0%, #FFE9DD 100%)",
            }}
        >
            <div>
                <p style={labelStyle}>Desktop</p>
                <MailPreview
                    mail={SampleMailStory.render()}
                    viewportWidth={desktopViewportWidth}
                    scale={scale}
                    title="Sample mail on desktop"
                    style={frameStyle}
                />
            </div>
            <div>
                <p style={labelStyle}>Mobile</p>
                <MailPreview
                    mail={SampleMailStory.render()}
                    viewportWidth={mobileViewportWidth}
                    scale={scale}
                    title="Sample mail on mobile"
                    style={frameStyle}
                />
            </div>
        </div>
    );
}
