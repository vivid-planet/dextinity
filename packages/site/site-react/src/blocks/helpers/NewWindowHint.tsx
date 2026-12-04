import { type AnchorHTMLAttributes, cloneElement, type ReactElement, type ReactNode } from "react";

import styles from "./NewWindowHint.module.scss";

export const defaultNewWindowHint = "(opens in new window)";

interface HintOptions {
    opensInNewWindow: boolean;
    hint: string;
    hintId: string;
}

interface Options extends HintOptions {
    linkProps: AnchorHTMLAttributes<HTMLAnchorElement>;
}

interface NewWindowHint {
    linkProps: Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "aria-label" | "aria-labelledby">;
    hintElement: ReactNode;
}

/**
 * An explicit `aria-label` or `aria-labelledby` replaces the link text as the accessible name,
 * so the hint must be added to them instead of only to the link text.
 */
export function getNewWindowHint({ opensInNewWindow, hint, hintId, linkProps }: Options): NewWindowHint {
    if (!opensInNewWindow) {
        return { linkProps: {}, hintElement: null };
    }

    if (linkProps["aria-labelledby"]) {
        return {
            linkProps: { "aria-labelledby": `${linkProps["aria-labelledby"]} ${hintId}` },
            hintElement: <HintText id={hintId} text={hint} />,
        };
    }

    if (linkProps["aria-label"]) {
        return { linkProps: { "aria-label": `${linkProps["aria-label"]} ${hint}` }, hintElement: null };
    }

    return { linkProps: {}, hintElement: <HintText text={hint} /> };
}

interface CloneOptions extends HintOptions {
    child: ReactElement<AnchorHTMLAttributes<HTMLAnchorElement>>;
    linkProps: AnchorHTMLAttributes<HTMLAnchorElement>;
}

export function cloneLinkWithNewWindowHint({ child, linkProps, ...hintOptions }: CloneOptions) {
    const mergedLinkProps = { ...child.props, ...linkProps };

    // React doesn't allow children next to dangerouslySetInnerHTML, so only an aria-label can carry the hint
    if (child.props.dangerouslySetInnerHTML) {
        const { linkProps: hintLinkProps } = getNewWindowHint({ ...hintOptions, linkProps: { "aria-label": mergedLinkProps["aria-label"] } });
        return cloneElement(child, { ...linkProps, ...hintLinkProps });
    }

    const { linkProps: hintLinkProps, hintElement } = getNewWindowHint({ ...hintOptions, linkProps: mergedLinkProps });

    if (!hintElement) {
        return cloneElement(child, { ...linkProps, ...hintLinkProps });
    }

    return cloneElement(
        child,
        { ...linkProps, ...hintLinkProps },
        <>
            {child.props.children}
            {hintElement}
        </>,
    );
}

// The leading space keeps screen readers from merging the hint with the last word of the link text
const HintText = ({ id, text }: { id?: string; text: string }) => (
    <span id={id} className={styles.visuallyHidden}>
        {` ${text}`}
    </span>
);
