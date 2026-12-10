"use client";

import { type AnchorHTMLAttributes, cloneElement, type DetailedHTMLProps, type MouseEventHandler, type ReactElement, useId } from "react";

import type { ExternalLinkBlockData } from "../blocks.generated";
import { usePreview } from "../preview/usePreview";
import { sendSitePreviewIFrameMessage } from "../sitePreview/iframebridge/sendSitePreviewIFrameMessage";
import { SitePreviewIFrameMessageType } from "../sitePreview/iframebridge/SitePreviewIFrameMessage";
import { cloneLinkWithNewWindowHint, defaultNewWindowHint, getNewWindowHint } from "./helpers/newWindowHint";
import type { PropsWithData } from "./PropsWithData";

interface ExternalLinkBlockProps extends PropsWithData<ExternalLinkBlockData>, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
    children: ReactElement;
    legacyBehavior?: boolean;
    /**
     * Visually hidden text that tells screen reader users the link opens in a new window.
     * Pass a translated text for non-English sites.
     */
    newWindowHint?: string;
}

export function ExternalLinkBlock({
    data: { targetUrl, openInNewWindow, noFollow },
    children,
    legacyBehavior,
    newWindowHint = defaultNewWindowHint,
    ...anchorProps
}: ExternalLinkBlockProps) {
    const preview = usePreview();
    const hintId = useId();

    if (preview.previewType === "SitePreview" || preview.previewType === "BlockPreview") {
        const onClick: MouseEventHandler = (event) => {
            event.preventDefault();
            if (preview.previewType === "SitePreview") {
                // send link to admin to handle external link
                sendSitePreviewIFrameMessage({
                    dextinityType: SitePreviewIFrameMessageType.OpenLink,
                    data: { link: { openInNewWindow, targetUrl, noFollow } },
                });
            }
        };

        if (legacyBehavior) {
            return cloneElement(children as ReactElement<DetailedHTMLProps<AnchorHTMLAttributes<HTMLAnchorElement>, HTMLAnchorElement>>, {
                ...anchorProps,
                href: "#",
                onClick,
            });
        }

        return (
            <a {...anchorProps} href="#" onClick={onClick}>
                {children}
            </a>
        );
    } else {
        if (!targetUrl) {
            if (legacyBehavior) {
                return children;
            }

            return <span className={anchorProps.className}>{children}</span>;
        }

        const href = targetUrl;
        const target = openInNewWindow ? "_blank" : anchorProps.target;
        const rel = [anchorProps.rel, noFollow ? "nofollow" : undefined].filter(Boolean).join(" ") || undefined;
        const hintOptions = { opensInNewWindow: target === "_blank", hint: newWindowHint, hintId };

        if (legacyBehavior) {
            return cloneLinkWithNewWindowHint({
                child: children as ReactElement<AnchorHTMLAttributes<HTMLAnchorElement>>,
                linkProps: { ...anchorProps, href, target, rel },
                ...hintOptions,
            });
        }

        const { linkProps: hintLinkProps, hintElement } = getNewWindowHint({ ...hintOptions, linkProps: anchorProps });

        return (
            <a {...anchorProps} {...hintLinkProps} href={href} target={target} rel={rel}>
                {children}
                {hintElement}
            </a>
        );
    }
}
