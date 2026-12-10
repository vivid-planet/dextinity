import { type IMjmlImageProps, MjmlImage as BaseMjmlImage } from "@faire/mjml-react";
import { MjmlHtml } from "@faire/mjml-react/extensions/index.js";
import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";

import { registerStyles } from "../../styles/registerStyles.js";
import { css } from "../../utils/css.js";
import { hideFromOutlookEndComment, hideFromOutlookStartComment } from "../../utils/outlookConditionalComment.js";
import { generateOutlookImageVml, generateOutlookImageVmlRow } from "./outlookVml.js";
import { useRewrittenImageSrc } from "./useRewrittenImageSrc.js";

export type MjmlImageProps = Omit<IMjmlImageProps, "borderRadius"> & {
    /** Corner radius of the image. */
    borderRadius?: CSSProperties["borderRadius"];
};

/**
 * Renders an MJML image that shrinks to the width of its column and keeps its aspect ratio.
 *
 * Must be placed within an `MjmlColumn`. For raw HTML context (e.g. inside `MjmlRaw`),
 * use `HtmlImage` instead.
 */
export function MjmlImage({
    className,
    borderRadius,
    src: passedSrc,
    width,
    height,
    alt,
    href,
    align,
    padding,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    ...restProps
}: MjmlImageProps): ReactNode {
    const src = useRewrittenImageSrc({ src: passedSrc, width, height });

    const imageNode = (
        <BaseMjmlImage
            className={clsx("mjmlImage", className)}
            borderRadius={borderRadius}
            src={src}
            width={width}
            height={height}
            alt={alt}
            href={href}
            align={align}
            padding={padding}
            paddingTop={paddingTop}
            paddingRight={paddingRight}
            paddingBottom={paddingBottom}
            paddingLeft={paddingLeft}
            {...restProps}
        />
    );

    const outlookImageVml = src === undefined ? null : generateOutlookImageVml({ src, width, height, borderRadius, alt, href });

    if (outlookImageVml === null) {
        return imageNode;
    }

    return (
        <>
            <MjmlHtml html={generateOutlookImageVmlRow({ outlookImageVml, align, padding, paddingTop, paddingRight, paddingBottom, paddingLeft })} />
            <MjmlHtml html={hideFromOutlookStartComment} />
            {imageNode}
            <MjmlHtml html={hideFromOutlookEndComment} />
        </>
    );
}

// `@media screen` instead of a breakpoint: Outlook.com checks breakpoints against the window, not the reading pane.
// Classic Outlook ignores `@media` and keeps MJML's inline pixel height.
registerStyles(css`
    @media screen {
        .mjmlImage img {
            height: auto !important;
        }
    }
`);
