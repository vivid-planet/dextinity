"use client";

import { type AnchorHTMLAttributes, cloneElement, type ReactElement } from "react";

import type { DamFileDownloadLinkBlockData } from "../blocks.generated";
import { withPreview } from "../iframebridge/withPreview";
import { defaultNewWindowHint, NewWindowHint } from "./helpers/NewWindowHint";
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
        const hint = opensInNewWindow ? <NewWindowHint>{newWindowHint}</NewWindowHint> : null;

        if (legacyBehavior) {
            const child = children as ReactElement<AnchorHTMLAttributes<HTMLAnchorElement>>;
            return cloneElement(
                child,
                {
                    ...anchorProps,
                    href,
                    target,
                    rel,
                },
                <>
                    {child.props.children}
                    {hint}
                </>,
            );
        }

        return (
            <a {...anchorProps} href={href} target={target} rel={rel}>
                {children}
                {hint}
            </a>
        );
    },
    { label: "DamFileDownloadLink" },
);
