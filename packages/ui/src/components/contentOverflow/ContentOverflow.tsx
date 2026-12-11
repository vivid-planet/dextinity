import { clsx } from "clsx";
import { type CSSProperties, forwardRef, type HTMLAttributes, type ReactNode, useRef, useState } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { useOverflowing } from "../../utils/useOverflowing";
import { Dialog, type DialogProps } from "../dialog/Dialog";
import { Icon, type IconProps } from "../icon/Icon";
import styles from "./ContentOverflow.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ContentOverflowOwnerState = {
    overflowing: boolean;
};

export interface ContentOverflowSlotProps {
    /** Props for the `viewport` slot, which cuts off the content. */
    viewport?: SlotPropsValue<ContentOverflowOwnerState, "div">;
    /** Props for the `content` slot, which holds the content in the component. */
    content?: SlotPropsValue<ContentOverflowOwnerState, "div">;
    /** Props for the `button` slot, which opens the dialog while the content is cut off. */
    button?: SlotPropsValue<ContentOverflowOwnerState, "button">;
    /** Props for the `openIcon` slot, the icon in the corner while the content is cut off. */
    openIcon?: Partial<IconProps>;
    /** Props for the `dialogContent` slot, which holds the full content in the dialog. */
    dialogContent?: SlotPropsValue<ContentOverflowOwnerState, "div">;
    /** Props for the dialog that shows the full content, e.g. its `size`. */
    dialog?: Partial<Omit<DialogProps, "open" | "onOpenChange" | "title" | "children">>;
}

export interface ContentOverflowLabels {
    /** The accessible name of the button that opens the dialog. Name what is shown, e.g. "Show full description". */
    open: string;
    /** The title of the dialog, e.g. the name of the column. */
    dialogTitle: string;
    /** The accessible name of the dialog's close button. */
    close: string;
}

const defaultLabels: ContentOverflowLabels = {
    open: "Show full content",
    dialogTitle: "Full content",
    close: "Close",
};

export interface ContentOverflowProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The content that may not fit, e.g. a long text or rich text. */
    children: ReactNode;
    /**
     * How many lines of text are shown before the content is cut off.
     *
     * @defaultValue `3`
     */
    maxLines?: number;
    /** Whether the dialog with the full content is open. Without it, a click on the cut-off content opens the dialog. */
    open?: boolean;
    /** Called when a click on the cut-off content, the close button, Escape, or a click on the backdrop requests to open or close the dialog. */
    onOpenChange?: (open: boolean) => void;
    /** Built-in texts: the name of the button and the title of the dialog. */
    labels?: Partial<ContentOverflowLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ContentOverflowSlotProps;
}

/**
 * Shows content that may not fit its place, e.g. a long text in a table cell or a card. Content that is too large is cut off
 * with a fade and opens in a dialog in full on click; content that fits shows as it is.
 */
export const ContentOverflow = forwardRef<HTMLDivElement, ContentOverflowProps>(function ContentOverflow(
    { children, maxLines = 3, open: openProp, onOpenChange, labels: labelsProp, className, style, slotProps, ...restProps },
    ref,
) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const dialogContentRef = useRef<HTMLDivElement>(null);
    const overflowing = useOverflowing(viewportRef, contentRef, "both");
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const open = openProp ?? uncontrolledOpen;
    const ownerState: ContentOverflowOwnerState = { overflowing };
    const labels = { ...defaultLabels, ...labelsProp };

    const setOpen = (nextOpen: boolean) => {
        setUncontrolledOpen(nextOpen);
        onOpenChange?.(nextOpen);
    };

    const viewportProps = resolveSlotProps<ContentOverflowOwnerState, "div", "div">({
        ownProps: { className: styles.viewport },
        slotProps: slotProps?.viewport,
        ownerState,
    });
    const contentProps = resolveSlotProps<ContentOverflowOwnerState, "div", "div">({
        // The cut-off content is a preview: links in it would act on a part of the content the user can't see in full
        ownProps: { className: styles.content, inert: overflowing },
        slotProps: slotProps?.content,
        ownerState,
    });
    const buttonProps = resolveSlotProps<ContentOverflowOwnerState, "button", "button">({
        ownProps: {
            type: "button",
            className: styles.button,
            "aria-label": labels.open,
            "aria-haspopup": "dialog",
            onClick: () => setOpen(true),
        },
        slotProps: slotProps?.button,
        ownerState,
    });

    const dialogContentProps = resolveSlotProps<ContentOverflowOwnerState, "div", "div">({
        // Focused on open instead of the close button, whose tooltip would take the first Escape
        ownProps: { className: styles.dialogContent, tabIndex: -1 },
        slotProps: slotProps?.dialogContent,
        ownerState,
    });
    const setViewportRef = useMergedRef(viewportRef, viewportProps.ref);
    const setContentRef = useMergedRef(contentRef, contentProps.ref);
    const setDialogContentRef = useMergedRef(dialogContentRef, dialogContentProps.ref);

    return (
        <div
            {...restProps}
            ref={ref}
            data-overflowing={ownerState.overflowing ? "" : undefined}
            className={clsx(styles.root, className)}
            style={{ "--_max-lines": maxLines, ...style } as CSSProperties}
        >
            <div {...viewportProps} ref={setViewportRef}>
                <div {...contentProps} ref={setContentRef}>
                    {children}
                </div>
            </div>
            {overflowing && (
                <button {...buttonProps}>
                    <Icon name="maximize" size="small" {...slotProps?.openIcon} className={clsx(styles.openIcon, slotProps?.openIcon?.className)} />
                </button>
            )}
            <Dialog
                {...slotProps?.dialog}
                initialFocus={slotProps?.dialog?.initialFocus ?? dialogContentRef}
                open={open}
                onOpenChange={setOpen}
                title={labels.dialogTitle}
                labels={{ close: labels.close, ...slotProps?.dialog?.labels }}
            >
                <div {...dialogContentProps} ref={setDialogContentRef}>
                    {children}
                </div>
            </Dialog>
        </div>
    );
});
