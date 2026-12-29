import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type CSSProperties,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Badge } from "../badge/Badge";
import { Icon } from "../icon/Icon";
import styles from "./AssetThumbnail.module.scss";

export type AssetThumbnailType = "image" | "video" | "document" | "folder";
export type AssetThumbnailRatio = "4:3" | "1:1" | "original";
export type AssetThumbnailBadge = "missingAlt";

/** A point in an image, as fractions of its width and height: `{ x: 0, y: 0 }` is the top left corner, `{ x: 1, y: 1 }` the bottom right. */
export interface FocalPoint {
    /** The horizontal position, from 0 (left) to 1 (right). */
    x: number;
    /** The vertical position, from 0 (top) to 1 (bottom). */
    y: number;
}

export interface AssetThumbnailLabels {
    /** The explanation of the `missingAlt` badge. */
    missingAlt: string;
}

const defaultLabels: AssetThumbnailLabels = {
    missingAlt: "Alt text missing",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type AssetThumbnailOwnerState = {
    type: AssetThumbnailType;
    ratio: AssetThumbnailRatio;
    selected: boolean;
};

type AssetThumbnailImageElement = ElementType<{ src?: string; alt?: string }>;
type AssetThumbnailBadgeElement = ElementType<{ variant: "warning"; tooltip: string }>;

type AssetThumbnailBadgeProps<BadgeElement extends AssetThumbnailBadgeElement> = Omit<ComponentPropsWithRef<BadgeElement>, "variant" | "tooltip">;

export interface AssetThumbnailSlots<
    Preview extends ElementType = "div",
    Image extends AssetThumbnailImageElement = "img",
    Badges extends ElementType = "span",
    BadgeElement extends AssetThumbnailBadgeElement = typeof Badge,
    Caption extends ElementType = "div",
> {
    /**
     * Element for the `preview` slot.
     *
     * @defaultValue `div`
     */
    preview?: Preview;
    /**
     * Element for the `image` slot.
     *
     * @defaultValue `img`
     */
    image?: Image;
    /**
     * Element for the `badges` slot.
     *
     * @defaultValue `span`
     */
    badges?: Badges;
    /**
     * Element for the `badge` slot.
     *
     * @defaultValue `Badge`
     */
    badge?: BadgeElement;
    /**
     * Element for the `caption` slot.
     *
     * @defaultValue `div`
     */
    caption?: Caption;
}

export interface AssetThumbnailSlotProps<
    Preview extends ElementType = "div",
    Image extends AssetThumbnailImageElement = "img",
    Badges extends ElementType = "span",
    BadgeElement extends AssetThumbnailBadgeElement = typeof Badge,
    Caption extends ElementType = "div",
> {
    /** Props for the `preview` slot, the framed picture. */
    preview?: SlotPropsValue<AssetThumbnailOwnerState, Preview>;
    /** Props for the `image` slot. */
    image?: SlotPropsValue<AssetThumbnailOwnerState, Image>;
    /** Props for the `badges` slot, the badges in the top right corner. */
    badges?: SlotPropsValue<AssetThumbnailOwnerState, Badges>;
    /** Props for the `badge` slot, applied to each badge. Pass `tabIndex: -1` when the thumbnail sits inside a focusable item. */
    badge?: AssetThumbnailBadgeProps<BadgeElement> | ((ownerState: AssetThumbnailOwnerState) => AssetThumbnailBadgeProps<BadgeElement>);
    /** Props for the `caption` slot, which holds the title and the meta line. */
    caption?: SlotPropsValue<AssetThumbnailOwnerState, Caption>;
}

export interface AssetThumbnailProps<
    Preview extends ElementType = "div",
    Image extends AssetThumbnailImageElement = "img",
    Badges extends ElementType = "span",
    BadgeElement extends AssetThumbnailBadgeElement = typeof Badge,
    Caption extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** What the asset is: images and videos show their picture, documents their first page, folders a folder. */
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
    /** Exceptions to point out in the top right corner: `missingAlt` for a missing alt text. */
    badges?: ReadonlyArray<AssetThumbnailBadge>;
    /** The file format shown in the bottom left corner of documents, e.g. "PDF". */
    fileType?: string;
    /** The length shown next to the play mark of videos, e.g. "0:42". */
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
    /** The badges' explanations, shown as tooltips. */
    labels?: Partial<AssetThumbnailLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: AssetThumbnailSlots<Preview, Image, Badges, BadgeElement, Caption>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: AssetThumbnailSlotProps<Preview, Image, Badges, BadgeElement, Caption>;
}

function toPercent(value: number) {
    return `${Math.round(Math.min(1, Math.max(0, value)) * 1000) / 10}%`;
}

/**
 * The preview of a file or folder: the picture cropped around its focal point, badges for exceptions, and an optional title and meta
 * line.
 */
export const AssetThumbnail: <
    Preview extends ElementType = "div",
    Image extends AssetThumbnailImageElement = "img",
    Badges extends ElementType = "span",
    BadgeElement extends AssetThumbnailBadgeElement = typeof Badge,
    Caption extends ElementType = "div",
>(
    props: AssetThumbnailProps<Preview, Image, Badges, BadgeElement, Caption> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function AssetThumbnail<
    Preview extends ElementType = "div",
    Image extends AssetThumbnailImageElement = "img",
    Badges extends ElementType = "span",
    BadgeElement extends AssetThumbnailBadgeElement = typeof Badge,
    Caption extends ElementType = "div",
>(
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
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: AssetThumbnailProps<Preview, Image, Badges, BadgeElement, Caption>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: AssetThumbnailOwnerState = { type, ratio, selected };

    const PreviewSlot: ElementType = slots?.preview ?? "div";
    const ImageSlot: ElementType = slots?.image ?? "img";
    const BadgesSlot: ElementType = slots?.badges ?? "span";
    const BadgeSlot: ElementType = slots?.badge ?? Badge;
    const CaptionSlot: ElementType = slots?.caption ?? "div";

    const previewProps = resolveSlotProps<AssetThumbnailOwnerState, Preview, "div">({
        ownProps: { className: styles.preview },
        slotProps: slotProps?.preview,
        ownerState,
    });
    const imageProps = resolveSlotProps<AssetThumbnailOwnerState, Image, "img">({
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
    const badgesProps = resolveSlotProps<AssetThumbnailOwnerState, Badges, "span">({
        ownProps: { className: styles.badges },
        slotProps: slotProps?.badges,
        ownerState,
    });
    const badgeSlotProps = slotProps?.badge;
    const badgeProps = typeof badgeSlotProps === "function" ? badgeSlotProps(ownerState) : badgeSlotProps;
    const captionProps = resolveSlotProps<AssetThumbnailOwnerState, Caption, "div">({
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
            className={clsx(styles.root, className)}
        >
            <PreviewSlot {...previewProps}>
                {ownerState.type === "folder" ? (
                    <span className={styles.folder} aria-hidden="true" />
                ) : src != null ? (
                    <ImageSlot {...imageProps} />
                ) : (
                    <span className={styles.placeholder} aria-hidden="true">
                        <Icon name={ownerState.type === "image" ? "image" : ownerState.type === "video" ? "play" : "file"} />
                    </span>
                )}
                {ownerState.type === "video" && (
                    <span className={styles.typeMark}>
                        <Icon name="play" />
                        {duration}
                    </span>
                )}
                {ownerState.type === "document" && fileType != null && <span className={styles.typeMark}>{fileType}</span>}
                {badges.length > 0 && (
                    <BadgesSlot {...badgesProps}>
                        {badges.map((badge) => (
                            <BadgeSlot {...badgeProps} key={badge} variant="warning" tooltip={labels.missingAlt} />
                        ))}
                    </BadgesSlot>
                )}
            </PreviewSlot>
            {(title != null || meta != null) && (
                <CaptionSlot {...captionProps}>
                    {title != null && <span className={styles.title}>{title}</span>}
                    {meta != null && <span className={styles.meta}>{meta}</span>}
                </CaptionSlot>
            )}
        </div>
    );
});
