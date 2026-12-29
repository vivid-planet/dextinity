import { clsx } from "clsx";
import { type CSSProperties, forwardRef, type HTMLAttributes, type ReactNode, type SyntheticEvent } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Badge } from "../badge/Badge";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./AssetThumbnail.module.scss";

export type AssetThumbnailType = "image" | "video" | "audio" | "document" | "folder";
export type AssetThumbnailRatio = "4:3" | "1:1" | "original";
export type AssetThumbnailBadge = "aiGenerated" | "missingAlt";

/** A point in an image, as fractions of its width and height: `{ x: 0, y: 0 }` is the top left corner, `{ x: 1, y: 1 }` the bottom right. */
export interface FocalPoint {
    /** The horizontal position, from 0 (left) to 1 (right). */
    x: number;
    /** The vertical position, from 0 (top) to 1 (bottom). */
    y: number;
}

export interface AssetThumbnailLabels {
    /** The explanation of the `aiGenerated` badge. */
    aiGenerated: string;
    /** The short text in the `aiGenerated` badge. */
    aiGeneratedMark: string;
    /** The explanation of the `missingAlt` badge. */
    missingAlt: string;
}

const defaultLabels: AssetThumbnailLabels = {
    aiGenerated: "AI-generated",
    aiGeneratedMark: "AI",
    missingAlt: "Alt text missing",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type AssetThumbnailOwnerState = {
    type: AssetThumbnailType;
    ratio: AssetThumbnailRatio;
    selected: boolean;
    archived: boolean;
    dropTarget: boolean;
    selecting: boolean;
};

export interface AssetThumbnailSlotProps {
    /** Props for the `preview` slot, the framed picture. */
    preview?: SlotPropsValue<AssetThumbnailOwnerState, "div">;
    /** Props for the `image` slot. */
    image?: SlotPropsValue<AssetThumbnailOwnerState, "img">;
    /** Props for the `badges` slot, the badges in the top right corner. */
    badges?: SlotPropsValue<AssetThumbnailOwnerState, "span">;
    /** Props for the `badge` slot, applied to each badge. Pass `tabIndex: -1` when the thumbnail sits inside a focusable item. */
    badge?: SlotPropsValue<AssetThumbnailOwnerState, "span">;
    /** Props for the `checkbox` slot, which holds the `checkbox` in the top start corner. */
    checkbox?: SlotPropsValue<AssetThumbnailOwnerState, "span">;
    /** Props for the `actions` slot, which holds the `actions` in the top end corner. */
    actions?: SlotPropsValue<AssetThumbnailOwnerState, "span">;
    /** Props for the `caption` slot, which holds the title and the meta line. */
    caption?: SlotPropsValue<AssetThumbnailOwnerState, "div">;
}

export interface AssetThumbnailProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** What the asset is: images and videos show their picture, documents their first page or audio files their waveform, folders a folder. */
    type: AssetThumbnailType;
    /** The URL of the preview picture. Leave it out for folders, and for documents without a page preview. */
    src?: string;
    /** The picture's text alternative. Leave it out when the title next to it already describes the asset. */
    alt?: string;
    /**
     * The point the crop is centered on.
     *
     * @defaultValue `{ x: 0.5, y: 0.5 }`
     */
    focalPoint?: FocalPoint;
    /**
     * The crop: `4:3` and `1:1` crop around the focal point, `original` keeps the picture's own proportions.
     *
     * @defaultValue `"4:3"`
     */
    ratio?: AssetThumbnailRatio;
    /** Facts to point out in the bottom end corner: `aiGenerated` for a picture made by AI, `missingAlt` for a missing alt text. */
    badges?: ReadonlyArray<AssetThumbnailBadge>;
    /** The file format shown in the bottom left corner of documents, e.g. "PDF". */
    fileType?: string;
    /** The length shown next to the play mark of videos and audio files, e.g. "0:42". */
    duration?: string;
    /** The file or folder name below the picture. */
    title?: ReactNode;
    /** Details below the title, e.g. "JPG · 2.4 MB" or "12 items". */
    meta?: ReactNode;
    /**
     * Marks the asset as selected with a ring.
     *
     * @defaultValue `false`
     */
    selected?: boolean;
    /**
     * Shows the picture in grey for an asset that is archived. Say so in `meta` too, e.g. "Archived", since screen readers don't learn
     * it from the picture.
     *
     * @defaultValue `false`
     */
    archived?: boolean;
    /**
     * Shows the thumbnail as the place where the dragged items go if the user drops them now, e.g. a folder. Say where they go in an
     * announcement too: screen readers don't learn it from the thumbnail.
     *
     * @defaultValue `false`
     */
    dropTarget?: boolean;
    /**
     * A `Checkbox` that selects the asset, in the top start corner. It shows while the pointer is over it or it has focus, while the
     * asset is `selected`, and while `selecting`. Clicks and key presses in it don't reach the thumbnail's own handlers.
     */
    checkbox?: ReactNode;
    /**
     * The asset's actions, usually a `Menu` behind a small `IconButton` with the `text` variant, in the top end corner. They show while
     * the pointer is over the thumbnail or the focus is inside it, while the asset is `selected`, and while a menu of the actions is
     * open. Clicks and key presses in them don't reach the thumbnail's own handlers.
     */
    actions?: ReactNode;
    /**
     * Shows the `checkbox` all the time, e.g. while the user selects several assets and at least one is selected.
     *
     * @defaultValue `false`
     */
    selecting?: boolean;
    /** The badges' explanations, shown as tooltips. */
    labels?: Partial<AssetThumbnailLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: AssetThumbnailSlotProps;
}

// Keeps clicks and key presses in the checkbox and the actions, including those in a menu's popup, from also opening or selecting the
// thumbnail
function stopPropagation(event: SyntheticEvent) {
    event.stopPropagation();
}

const placeholderIcons = {
    image: "image",
    video: "play",
    audio: "file-audio",
    document: "file",
    folder: "folder",
} satisfies Record<AssetThumbnailType, IconName>;

function toPercent(value: number) {
    return `${Math.round(Math.min(1, Math.max(0, value)) * 1000) / 10}%`;
}

/**
 * The preview of a file or folder: the picture cropped around its focal point, badges for exceptions, and an optional title and meta
 * line. In a library of files, it also holds a checkbox and actions, and shows whether the asset is selected, archived, or a drop
 * target.
 */
export const AssetThumbnail = forwardRef<HTMLDivElement, AssetThumbnailProps>(function AssetThumbnail(
    {
        type,
        src,
        alt = "",
        focalPoint,
        ratio = "4:3",
        badges = [],
        fileType,
        duration,
        title,
        meta,
        selected = false,
        archived = false,
        dropTarget = false,
        checkbox,
        actions,
        selecting = false,
        labels: labelsProp,
        className,
        slotProps,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: AssetThumbnailOwnerState = { type, ratio, selected, archived, dropTarget, selecting };

    const previewProps = resolveSlotProps<AssetThumbnailOwnerState, "div", "div">({
        ownProps: { className: styles.preview },
        slotProps: slotProps?.preview,
        ownerState,
    });
    const imageProps = resolveSlotProps<AssetThumbnailOwnerState, "img", "img">({
        ownProps: {
            className: styles.image,
            src,
            alt,
            draggable: false,
            style: { objectPosition: `${toPercent(focalPoint?.x ?? 0.5)} ${toPercent(focalPoint?.y ?? 0.5)}` } satisfies CSSProperties,
        },
        slotProps: slotProps?.image,
        ownerState,
    });
    const badgesProps = resolveSlotProps<AssetThumbnailOwnerState, "span", "span">({
        ownProps: { className: styles.badges },
        slotProps: slotProps?.badges,
        ownerState,
    });
    const badgeProps = resolveSlotProps<AssetThumbnailOwnerState, "span", "span">({
        ownProps: {},
        slotProps: slotProps?.badge,
        ownerState,
    });
    const checkboxProps = resolveSlotProps<AssetThumbnailOwnerState, "span", "span">({
        ownProps: { className: styles.checkbox, onClick: stopPropagation, onKeyDown: stopPropagation },
        slotProps: slotProps?.checkbox,
        ownerState,
    });
    const actionsProps = resolveSlotProps<AssetThumbnailOwnerState, "span", "span">({
        ownProps: { className: styles.actions, onClick: stopPropagation, onKeyDown: stopPropagation },
        slotProps: slotProps?.actions,
        ownerState,
    });
    const captionProps = resolveSlotProps<AssetThumbnailOwnerState, "div", "div">({
        ownProps: { className: styles.caption },
        slotProps: slotProps?.caption,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-type={ownerState.type}
            data-ratio={ownerState.ratio}
            data-selected={ownerState.selected ? "" : undefined}
            data-archived={ownerState.archived ? "" : undefined}
            data-droptarget={ownerState.dropTarget ? "" : undefined}
            data-selecting={ownerState.selecting ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <div {...previewProps}>
                {ownerState.type === "folder" ? (
                    <span className={styles.folder} aria-hidden="true" />
                ) : src != null ? (
                    <img {...imageProps} />
                ) : (
                    <span className={styles.placeholder} aria-hidden="true">
                        <Icon name={placeholderIcons[ownerState.type]} />
                    </span>
                )}
                {(ownerState.type === "video" || (ownerState.type === "audio" && duration != null)) && (
                    <span className={styles.typeMark}>
                        <Icon name="play" />
                        {duration}
                    </span>
                )}
                {ownerState.type === "document" && fileType != null && <span className={styles.typeMark}>{fileType}</span>}
                {badges.length > 0 && (
                    <span {...badgesProps}>
                        {badges.map((badge) =>
                            badge === "aiGenerated" ? (
                                <Tooltip key={badge} content={labels.aiGenerated}>
                                    <span
                                        role="img"
                                        aria-label={labels.aiGenerated}
                                        tabIndex={0}
                                        {...badgeProps}
                                        className={clsx(styles.aiBadge, badgeProps.className)}
                                    >
                                        <span aria-hidden="true">{labels.aiGeneratedMark}</span>
                                    </span>
                                </Tooltip>
                            ) : (
                                <Badge {...badgeProps} key={badge} variant="warning" tooltip={labels.missingAlt} />
                            ),
                        )}
                    </span>
                )}
                {checkbox != null && <span {...checkboxProps}>{checkbox}</span>}
                {actions != null && <span {...actionsProps}>{actions}</span>}
            </div>
            {(title != null || meta != null) && (
                <div {...captionProps}>
                    {title != null && <span className={styles.title}>{title}</span>}
                    {meta != null && <span className={styles.meta}>{meta}</span>}
                </div>
            )}
        </div>
    );
});
