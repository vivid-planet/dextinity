"use client";

import { type AnchorHTMLAttributes, type ReactElement, useId } from "react";

import type { DamFileDownloadLinkBlockData } from "../blocks.generated";
import { withPreview } from "../iframebridge/withPreview";
import { cloneLinkWithNewWindowHint, defaultNewWindowHint, getNewWindowHint } from "./helpers/newWindowHint";
import type { PropsWithData } from "./PropsWithData";

interface Props extends PropsWithData<DamFileDownloadLinkBlockData>, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
    children: ReactElement;
    legacyBehavior?: boolean;
    /**
     * Visually hidden text that tells screen reader users the link opens in a new window.
     * Pass a translated text for non-English sites.
     */
    newWindowHint?: string;
}

export const DamFileDownloadLinkBlock = withPreview(
    ({ data: { file, openFileType }, children, legacyBehavior, newWindowHint = defaultNewWindowHint, ...anchorProps }: Props) => {
        const hintId = useId();

        if (!file) {
            if (legacyBehavior) {
                return children;
            }

            return <span className={anchorProps.className}>{children}</span>;
        }

        const href = file.fileUrl;
        const target = openFileType === "NewTab" ? "_blank" : anchorProps.target;
        const opensInNewWindow = target === "_blank";
        const rel = opensInNewWindow ? [anchorProps.rel, "noopener"].filter(Boolean).join(" ") : anchorProps.rel;
        const hintOptions = { opensInNewWindow, hint: newWindowHint, hintId };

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
    },
    { label: "DamFileDownloadLink" },
);
