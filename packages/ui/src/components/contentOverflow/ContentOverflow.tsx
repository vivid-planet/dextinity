import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { useOverflowing } from "../../utils/useOverflowing";
import { Dialog, type DialogProps } from "../dialog/Dialog";
import { Icon } from "../icon/Icon";
import styles from "./ContentOverflow.module.scss";

type DivElement = "div" | JSXElementConstructor<ComponentPropsWithRef<"div">>;
type ButtonElement = ElementType<{ type?: "button" }>;
type OpenIconElement = ElementType<{ name: "maximize"; size: "small"; className?: string }>;
type DialogElement = ElementType<Pick<DialogProps, "open" | "onOpenChange" | "title" | "initialFocus" | "labels" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ContentOverflowOwnerState = {
    overflowing: boolean;
};

export interface ContentOverflowSlots<
    Viewport extends DivElement = "div",
    Content extends DivElement = "div",
    Button extends ButtonElement = "button",
    OpenIcon extends OpenIconElement = typeof Icon,
    DialogContent extends DivElement = "div",
    DialogSlot extends DialogElement = JSXElementConstructor<DialogProps>,
> {
    /**
     * Element for the `viewport` slot.
     *
     * @defaultValue `div`
     */
    viewport?: Viewport;
    /**
     * Element for the `content` slot.
     *
     * @defaultValue `div`
     */
    content?: Content;
    /**
     * Element for the `button` slot.
     *
     * @defaultValue `button`
     */
    button?: Button;
    /**
     * Element for the `openIcon` slot.
     *
     * @defaultValue `Icon`
     */
    openIcon?: OpenIcon;
    /**
     * Element for the `dialogContent` slot.
     *
     * @defaultValue `div`
     */
    dialogContent?: DialogContent;
    /**
     * Element for the `dialog` slot.
     *
     * @defaultValue `Dialog`
     */
    dialog?: DialogSlot;
}

export interface ContentOverflowSlotProps<
    Viewport extends DivElement = "div",
    Content extends DivElement = "div",
    Button extends ButtonElement = "button",
    OpenIcon extends OpenIconElement = typeof Icon,
    DialogContent extends DivElement = "div",
    DialogSlot extends DialogElement = JSXElementConstructor<DialogProps>,
> {
    /** Props for the `viewport` slot, which cuts off the content. */
    viewport?: SlotPropsValue<ContentOverflowOwnerState, Viewport>;
    /** Props for the `content` slot, which holds the content in the component. */
    content?: SlotPropsValue<ContentOverflowOwnerState, Content>;
    /** Props for the `button` slot, which opens the dialog while the content is cut off. */
    button?: SlotPropsValue<ContentOverflowOwnerState, Button>;
    /** Props for the `openIcon` slot, the icon in the corner while the content is cut off. */
    openIcon?: Partial<ComponentPropsWithRef<OpenIcon>>;
    /** Props for the `dialogContent` slot, which holds the full content in the dialog. */
    dialogContent?: SlotPropsValue<ContentOverflowOwnerState, DialogContent>;
    /** Props for the dialog that shows the full content, e.g. its `size`. */
    dialog?: Partial<Omit<ComponentPropsWithRef<DialogSlot>, "open" | "onOpenChange" | "title" | "children">>;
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

export interface ContentOverflowProps<
    Viewport extends DivElement = "div",
    Content extends DivElement = "div",
    Button extends ButtonElement = "button",
    OpenIcon extends OpenIconElement = typeof Icon,
    DialogContent extends DivElement = "div",
    DialogSlot extends DialogElement = JSXElementConstructor<DialogProps>,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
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
    /** Sets which element a named inner part renders as. */
    slots?: ContentOverflowSlots<Viewport, Content, Button, OpenIcon, DialogContent, DialogSlot>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ContentOverflowSlotProps<Viewport, Content, Button, OpenIcon, DialogContent, DialogSlot>;
}

/**
 * Shows content that may not fit its place, e.g. a long text in a table cell or a card. Content that is too large is cut off
 * with a fade and opens in a dialog in full on click; content that fits shows as it is.
 */
export const ContentOverflow: <
    Viewport extends DivElement = "div",
    Content extends DivElement = "div",
    Button extends ButtonElement = "button",
    OpenIcon extends OpenIconElement = typeof Icon,
    DialogContent extends DivElement = "div",
    DialogSlot extends DialogElement = JSXElementConstructor<DialogProps>,
>(
    props: ContentOverflowProps<Viewport, Content, Button, OpenIcon, DialogContent, DialogSlot> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function ContentOverflow<
    Viewport extends DivElement = "div",
    Content extends DivElement = "div",
    Button extends ButtonElement = "button",
    OpenIcon extends OpenIconElement = typeof Icon,
    DialogContent extends DivElement = "div",
    DialogSlot extends DialogElement = JSXElementConstructor<DialogProps>,
>(
    {
        children,
        maxLines = 3,
        open: openProp,
        onOpenChange,
        labels: labelsProp,
        className,
        style,
        slots,
        slotProps,
        ...restProps
    }: ContentOverflowProps<Viewport, Content, Button, OpenIcon, DialogContent, DialogSlot>,
    ref: ForwardedRef<HTMLDivElement>,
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

    const ViewportSlot: ElementType = slots?.viewport ?? "div";
    const ContentSlot: ElementType = slots?.content ?? "div";
    const ButtonSlot: ElementType = slots?.button ?? "button";
    const OpenIconSlot: ElementType = slots?.openIcon ?? Icon;
    const DialogContentSlot: ElementType = slots?.dialogContent ?? "div";
    const DialogSlotElement: ElementType = slots?.dialog ?? Dialog;

    const viewportProps = resolveSlotProps<ContentOverflowOwnerState, Viewport, "div">({
        ownProps: { className: styles.viewport },
        slotProps: slotProps?.viewport,
        ownerState,
    });
    const contentProps = resolveSlotProps<ContentOverflowOwnerState, Content, "div">({
        // The cut-off content is a preview: links in it would act on a part of the content the user can't see in full
        ownProps: { className: styles.content, inert: overflowing },
        slotProps: slotProps?.content,
        ownerState,
    });
    const buttonProps = resolveSlotProps<ContentOverflowOwnerState, Button, "button">({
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

    const dialogContentProps = resolveSlotProps<ContentOverflowOwnerState, DialogContent, "div">({
        // Focused on open instead of the close button, whose tooltip would take the first Escape
        ownProps: { className: styles.dialogContent, tabIndex: -1 },
        slotProps: slotProps?.dialogContent,
        ownerState,
    });
    const dialogSlotProps: Partial<Pick<DialogProps, "initialFocus" | "labels">> | undefined = slotProps?.dialog;
    const setViewportRef = useMergedRef(viewportRef, viewportProps.ref);
    const setContentRef = useMergedRef(contentRef, contentProps.ref);
    const setDialogContentRef = useMergedRef(dialogContentRef, dialogContentProps.ref);

    return (
        <div
            {...restProps}
            ref={ref}
            data-overflowing={ownerState.overflowing ? "" : undefined}
            className={clsx(styles.root, className)}
            style={{ "--_max-lines": maxLines, ...style }}
        >
            <ViewportSlot {...viewportProps} ref={setViewportRef}>
                <ContentSlot {...contentProps} ref={setContentRef}>
                    {children}
                </ContentSlot>
            </ViewportSlot>
            {overflowing && (
                <ButtonSlot {...buttonProps}>
                    <OpenIconSlot
                        name="maximize"
                        size="small"
                        {...slotProps?.openIcon}
                        className={clsx(styles.openIcon, slotProps?.openIcon?.className)}
                    />
                </ButtonSlot>
            )}
            <DialogSlotElement
                {...slotProps?.dialog}
                initialFocus={dialogSlotProps?.initialFocus ?? dialogContentRef}
                open={open}
                onOpenChange={setOpen}
                title={labels.dialogTitle}
                labels={{ close: labels.close, ...dialogSlotProps?.labels }}
            >
                <DialogContentSlot {...dialogContentProps} ref={setDialogContentRef}>
                    {children}
                </DialogContentSlot>
            </DialogSlotElement>
        </div>
    );
});
