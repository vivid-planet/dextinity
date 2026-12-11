import { clsx } from "clsx";
import {
    type CSSProperties,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
    type RefAttributes,
    useRef,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import type { FocalPoint } from "../assetThumbnail/AssetThumbnail";
import { type ControlAriaProps, useGroupControl } from "../field/ControlFrame";
import styles from "./FocalPointPicker.module.scss";

type FocalPointPickerImageElement = ElementType<{ src?: string; alt?: string }>;

export interface FocalPointPickerLabels {
    /** The accessible name of the point. */
    marker: string;
    /** Marks a point that comes from image analysis. */
    auto: string;
    /** Reads the point's position to screen readers. */
    valueText: (value: FocalPoint) => string;
}

const defaultLabels: FocalPointPickerLabels = {
    marker: "Focal point",
    auto: "Automatic",
    valueText: ({ x, y }) => `${Math.round(x * 100)} % from the left, ${Math.round(y * 100)} % from the top`,
};

const defaultRatios = ["16:9", "4:3", "1:1", "9:16"];

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FocalPointPickerOwnerState = {
    auto: boolean;
    disabled: boolean;
    readOnly: boolean;
    invalid: boolean;
};

export interface FocalPointPickerSlots<
    Stage extends ElementType = "div",
    ImageElement extends FocalPointPickerImageElement = "img",
    Marker extends ElementType = "span",
    Previews extends ElementType = "div",
> {
    /**
     * Element for the `stage` slot.
     *
     * @defaultValue `div`
     */
    stage?: Stage;
    /**
     * Element for the `image` slot.
     *
     * @defaultValue `img`
     */
    image?: ImageElement;
    /**
     * Element for the `marker` slot.
     *
     * @defaultValue `span`
     */
    marker?: Marker;
    /**
     * Element for the `previews` slot.
     *
     * @defaultValue `div`
     */
    previews?: Previews;
}

export interface FocalPointPickerSlotProps<
    Stage extends ElementType = "div",
    ImageElement extends FocalPointPickerImageElement = "img",
    Marker extends ElementType = "span",
    Previews extends ElementType = "div",
> {
    /** Props for the `stage` slot, the area holding the image and the point. */
    stage?: SlotPropsValue<FocalPointPickerOwnerState, Stage>;
    /** Props for the `image` slot. */
    image?: SlotPropsValue<FocalPointPickerOwnerState, ImageElement>;
    /** Props for the `marker` slot, the draggable point. */
    marker?: SlotPropsValue<FocalPointPickerOwnerState, Marker>;
    /** Props for the `previews` slot, the row of crops. */
    previews?: SlotPropsValue<FocalPointPickerOwnerState, Previews>;
}

export interface FocalPointPickerProps<
    Stage extends ElementType = "div",
    ImageElement extends FocalPointPickerImageElement = "img",
    Marker extends ElementType = "span",
    Previews extends ElementType = "div",
>
    extends ControlAriaProps, Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onChange" | keyof ControlAriaProps> {
    /** The URL of the image. */
    src: string;
    /** The image's text alternative. */
    alt?: string;
    /** The point the crops are centered on, as fractions of the image's width and height. */
    value: FocalPoint;
    /** Called with the new point while clicking, dragging, or pressing the arrow keys. */
    onChange: (value: FocalPoint) => void;
    /**
     * The crops previewed next to the image, as `width:height`. An empty array hides the previews.
     *
     * @defaultValue `["16:9", "4:3", "1:1", "9:16"]`
     */
    ratios?: ReadonlyArray<string>;
    /**
     * Marks the point as suggested by image analysis, until someone sets it. Set it to `false` in `onChange`.
     *
     * @defaultValue `false`
     */
    auto?: boolean;
    /**
     * Prevents moving the point. Ignored inside a `Field`, which takes it from its own `disabled`.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Shows the point without letting the user move it; the point stays focusable. Ignored inside a `Field`, which takes it from its own
     * `readOnly`.
     *
     * @defaultValue `false`
     */
    readOnly?: boolean;
    /** The built-in texts. */
    labels?: Partial<FocalPointPickerLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: FocalPointPickerSlots<Stage, ImageElement, Marker, Previews>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FocalPointPickerSlotProps<Stage, ImageElement, Marker, Previews>;
}

function clamp(value: number) {
    return Math.min(1, Math.max(0, value));
}

function round(value: number) {
    return Math.round(value * 1000) / 1000;
}

function toPercent(value: number) {
    return `${Math.round(clamp(value) * 1000) / 10}%`;
}

/**
 * Sets the point an image is cropped around, by clicking or dragging in the image or with the arrow keys, and previews the crops. For a
 * label, description, or a validation message, put it in a `Field` with `layout="group"`, whose label names the picker's group.
 */
export const FocalPointPicker: <
    Stage extends ElementType = "div",
    ImageElement extends FocalPointPickerImageElement = "img",
    Marker extends ElementType = "span",
    Previews extends ElementType = "div",
>(
    props: FocalPointPickerProps<Stage, ImageElement, Marker, Previews> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function FocalPointPicker<
    Stage extends ElementType = "div",
    ImageElement extends FocalPointPickerImageElement = "img",
    Marker extends ElementType = "span",
    Previews extends ElementType = "div",
>(
    {
        src,
        alt = "",
        value,
        onChange,
        ratios = defaultRatios,
        auto = false,
        disabled: disabledProp,
        readOnly: readOnlyProp,
        labels: labelsProp,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
        className,
        slots,
        slotProps,
        ...restProps
    }: FocalPointPickerProps<Stage, ImageElement, Marker, Previews>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const { control } = useGroupControl({
        controlName: "FocalPointPicker",
        describeRequired: true,
        disabled: disabledProp,
        readOnly: readOnlyProp,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": ariaDescribedBy,
        "aria-invalid": ariaInvalid,
    });
    const { disabled, readOnly } = control;
    const editable = !disabled && !readOnly;
    const ownerState: FocalPointPickerOwnerState = { auto, disabled, readOnly, invalid: control["aria-invalid"] === true };
    const markerRef = useRef<HTMLSpanElement>(null);
    const objectPosition = `${toPercent(value.x)} ${toPercent(value.y)}`;

    const setFromPointer = (event: PointerEvent<HTMLDivElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
            return;
        }
        onChange({ x: round(clamp((event.clientX - rect.left) / rect.width)), y: round(clamp((event.clientY - rect.top) / rect.height)) });
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
        if (!editable) {
            return;
        }
        const step = event.shiftKey ? 0.1 : 0.01;
        const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        const move = moves[event.key];
        if (move == null) {
            return;
        }
        event.preventDefault();
        onChange({ x: round(clamp(value.x + move[0])), y: round(clamp(value.y + move[1])) });
    };

    const StageSlot: ElementType = slots?.stage ?? "div";
    const ImageSlot: ElementType = slots?.image ?? "img";
    const MarkerSlot: ElementType = slots?.marker ?? "span";
    const PreviewsSlot: ElementType = slots?.previews ?? "div";

    const stageProps = resolveSlotProps<FocalPointPickerOwnerState, Stage, "div">({
        ownProps: {
            className: styles.stage,
            onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
                if (!editable || event.button !== 0) {
                    return;
                }
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                markerRef.current?.focus({ preventScroll: true });
                setFromPointer(event);
            },
            onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
                if (editable && event.currentTarget.hasPointerCapture(event.pointerId)) {
                    setFromPointer(event);
                }
            },
        },
        slotProps: slotProps?.stage,
        ownerState,
    });
    const imageProps = resolveSlotProps<FocalPointPickerOwnerState, ImageElement, "img">({
        ownProps: { className: styles.image, src, alt, draggable: false },
        slotProps: slotProps?.image,
        ownerState,
    });
    const markerProps = resolveSlotProps<FocalPointPickerOwnerState, Marker, "span">({
        ownProps: {
            ref: markerRef,
            className: styles.marker,
            role: "slider",
            tabIndex: disabled ? -1 : 0,
            "aria-label": labels.marker,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": Math.round(clamp(value.x) * 100),
            "aria-valuetext": labels.valueText(value),
            "aria-disabled": disabled || undefined,
            "aria-readonly": readOnly || undefined,
            "aria-invalid": control["aria-invalid"],
            "aria-describedby": control["aria-describedby"],
            style: { insetInlineStart: toPercent(value.x), insetBlockStart: toPercent(value.y) } satisfies CSSProperties,
            onKeyDown: handleKeyDown,
        },
        slotProps: slotProps?.marker,
        ownerState,
    });
    const previewsProps = resolveSlotProps<FocalPointPickerOwnerState, Previews, "div">({
        ownProps: { className: styles.previews },
        slotProps: slotProps?.previews,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-auto={ownerState.auto ? "" : undefined}
            role="group"
            aria-label={control["aria-label"]}
            aria-labelledby={control["aria-labelledby"]}
            data-disabled={ownerState.disabled ? "" : undefined}
            data-readonly={ownerState.readOnly ? "" : undefined}
            data-invalid={ownerState.invalid ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <StageSlot {...stageProps}>
                <ImageSlot {...imageProps} />
                <MarkerSlot {...markerProps} />
                {ownerState.auto && <span className={styles.autoTag}>{labels.auto}</span>}
            </StageSlot>
            {ratios.length > 0 && (
                <PreviewsSlot {...previewsProps}>
                    {ratios.map((ratio) => (
                        <figure key={ratio} className={styles.preview}>
                            <img
                                className={styles.previewImage}
                                src={src}
                                alt=""
                                draggable={false}
                                style={{ aspectRatio: ratio.replace(":", " / "), objectPosition }}
                            />
                            <figcaption className={styles.previewCaption}>{ratio.replace(":", "/")}</figcaption>
                        </figure>
                    ))}
                </PreviewsSlot>
            )}
        </div>
    );
});
