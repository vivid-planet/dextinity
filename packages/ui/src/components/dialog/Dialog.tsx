import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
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
    type RefObject,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { FieldContextReset } from "../field/fieldContext";
import { Icon } from "../icon/Icon";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import styles from "./Dialog.module.scss";

type DialogSize = "small" | "default" | "large";
type DialogRole = "dialog" | "alertdialog";
type BackdropElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Backdrop>>;
type ViewportElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Viewport>>;
type TitleElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Title>>;
type DescriptionElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Description>>;
type CloseButtonElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "size" | "disabled" | "aria-label">>;

const defaultLabels = {
    close: "Close",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type DialogOwnerState = {
    size: DialogSize;
    role: DialogRole;
    dismissible: boolean;
};

interface DialogSlots<
    Backdrop extends BackdropElement,
    Viewport extends ViewportElement,
    Header extends ElementType,
    Title extends TitleElement,
    Description extends DescriptionElement,
    CloseButton extends CloseButtonElement,
    Body extends ElementType,
    Footer extends ElementType,
> {
    /**
     * Element for the `backdrop` slot.
     *
     * @defaultValue base-ui `Dialog.Backdrop`
     */
    backdrop?: Backdrop;
    /**
     * Element for the `viewport` slot.
     *
     * @defaultValue base-ui `Dialog.Viewport`
     */
    viewport?: Viewport;
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `title` slot.
     *
     * @defaultValue base-ui `Dialog.Title`
     */
    title?: Title;
    /**
     * Element for the `description` slot.
     *
     * @defaultValue base-ui `Dialog.Description`
     */
    description?: Description;
    /**
     * Element for the `closeButton` slot.
     *
     * @defaultValue `IconButton`
     */
    closeButton?: CloseButton;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue `div`
     */
    body?: Body;
    /**
     * Element for the `footer` slot.
     *
     * @defaultValue `div`
     */
    footer?: Footer;
}

export interface DialogSlotProps<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Viewport extends ViewportElement = typeof BaseDialog.Viewport,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
> {
    /** Props for the `backdrop` slot, which dims the page. */
    backdrop?: SlotPropsValue<DialogOwnerState, Backdrop>;
    /** Props for the `viewport` slot, which centers the dialog. */
    viewport?: SlotPropsValue<DialogOwnerState, Viewport>;
    /** Props for the `header` slot. */
    header?: SlotPropsValue<DialogOwnerState, Header>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<DialogOwnerState, Title>;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<DialogOwnerState, Description>;
    /** Props for the `closeButton` slot. */
    closeButton?: Partial<Omit<ComponentPropsWithRef<CloseButton>, "className" | "disabled">> & { className?: string; disabled?: boolean };
    /** Props for the `body` slot. */
    body?: SlotPropsValue<DialogOwnerState, Body>;
    /** Props for the `footer` slot. */
    footer?: SlotPropsValue<DialogOwnerState, Footer>;
}

export interface DialogProps<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Viewport extends ViewportElement = typeof BaseDialog.Viewport,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title" | "role"> {
    /** Whether the dialog is open. */
    open: boolean;
    /** Called when the close button, Escape, or a click on the backdrop requests to close the dialog, unless it isn't `dismissible`. */
    onOpenChange: (open: boolean) => void;
    /** What the dialog is about, as its heading. */
    title: string;
    /** A sentence under the title, e.g. the consequence of the decision. */
    description?: string;
    /** The actions, as `Button`s: secondary ones first, the primary one last. */
    footer?: ReactNode;
    /**
     * The width: `small` (440 px) for questions, `default` (640 px), `large` (960 px).
     *
     * @defaultValue `"default"`
     */
    size?: DialogSize;
    /**
     * `alertdialog` for a question that needs an answer: it doesn't close on a click on the backdrop. Prefer `ConfirmDialog`.
     *
     * @defaultValue `"dialog"`
     */
    role?: DialogRole;
    /**
     * Hides the close button in the corner; Escape still closes the dialog.
     *
     * @defaultValue `false`
     */
    hideCloseButton?: boolean;
    /**
     * Whether Escape, a click on the backdrop, and the close button close the dialog. Turn it off while the dialog's task runs, e.g.
     * while saving, so it can't be closed halfway; the footer's actions still can.
     *
     * @defaultValue `true`
     */
    dismissible?: boolean;
    /** The element focused when the dialog opens. Without it, the first focusable element gets focus. */
    initialFocus?: RefObject<HTMLElement | null>;
    /** Built-in texts, e.g. the close button's accessible name. */
    labels?: Partial<typeof defaultLabels>;
    /** The content, e.g. a short form. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: DialogSlots<Backdrop, Viewport, Header, Title, Description, CloseButton, Body, Footer>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: DialogSlotProps<Backdrop, Viewport, Header, Title, Description, CloseButton, Body, Footer>;
}

/**
 * A modal window for a decision or a short task that needs full attention. Focus stays in the dialog and returns to the
 * trigger on close.
 */
export const Dialog: <
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Viewport extends ViewportElement = typeof BaseDialog.Viewport,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
>(
    props: DialogProps<Backdrop, Viewport, Header, Title, Description, CloseButton, Body, Footer> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Dialog<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Viewport extends ViewportElement = typeof BaseDialog.Viewport,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
>(
    {
        open,
        onOpenChange,
        title,
        description,
        children,
        footer,
        size = "default",
        role = "dialog",
        hideCloseButton = false,
        dismissible = true,
        initialFocus,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: DialogProps<Backdrop, Viewport, Header, Title, Description, CloseButton, Body, Footer>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: DialogOwnerState = { size, role, dismissible };
    const labels = { ...defaultLabels, ...labelsProp };
    const { anchorRef, container } = useThemePortalContainer<HTMLSpanElement>();
    const Root = ownerState.role === "alertdialog" ? BaseAlertDialog.Root : BaseDialog.Root;

    const BackdropSlot: ElementType = slots?.backdrop ?? BaseDialog.Backdrop;
    const ViewportSlot: ElementType = slots?.viewport ?? BaseDialog.Viewport;
    const HeaderSlot: ElementType = slots?.header ?? "div";
    const TitleSlot: ElementType = slots?.title ?? BaseDialog.Title;
    const DescriptionSlot: ElementType = slots?.description ?? BaseDialog.Description;
    const CloseButtonSlot: ElementType = slots?.closeButton ?? IconButton;
    const BodySlot: ElementType = slots?.body ?? "div";
    const FooterSlot: ElementType = slots?.footer ?? "div";

    const backdropProps = resolveSlotProps<DialogOwnerState, Backdrop, typeof BaseDialog.Backdrop>({
        ownProps: { className: styles.backdrop },
        slotProps: slotProps?.backdrop,
        ownerState,
    });
    const viewportProps = resolveSlotProps<DialogOwnerState, Viewport, typeof BaseDialog.Viewport>({
        ownProps: { className: styles.viewport },
        slotProps: slotProps?.viewport,
        ownerState,
    });
    const headerProps = resolveSlotProps<DialogOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const titleProps = resolveSlotProps<DialogOwnerState, Title, typeof BaseDialog.Title>({
        ownProps: { className: styles.title, children: title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<DialogOwnerState, Description, typeof BaseDialog.Description>({
        ownProps: { className: styles.description, children: description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const bodyProps = resolveSlotProps<DialogOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });
    const footerProps = resolveSlotProps<DialogOwnerState, Footer, "div">({
        ownProps: { className: styles.footer },
        slotProps: slotProps?.footer,
        ownerState,
    });

    return (
        <>
            <span ref={anchorRef} hidden />
            <Root
                open={open}
                disablePointerDismissal={!ownerState.dismissible}
                onOpenChange={(nextOpen) => {
                    if (nextOpen || ownerState.dismissible) {
                        onOpenChange(nextOpen);
                    }
                }}
            >
                <BaseDialog.Portal container={container}>
                    <FieldContextReset>
                        <BackdropSlot {...backdropProps} />
                        <ViewportSlot {...viewportProps}>
                            <BaseDialog.Popup
                                {...restProps}
                                ref={ref}
                                initialFocus={initialFocus}
                                data-size={ownerState.size}
                                data-dismissible={ownerState.dismissible ? "" : undefined}
                                className={clsx(styles.root, className)}
                            >
                                <HeaderSlot {...headerProps}>
                                    <TitleSlot {...titleProps} />
                                    {description != null && <DescriptionSlot {...descriptionProps} />}
                                </HeaderSlot>
                                {children != null && <BodySlot {...bodyProps}>{children}</BodySlot>}
                                {footer != null && <FooterSlot {...footerProps}>{footer}</FooterSlot>}
                                {!hideCloseButton && (
                                    <BaseDialog.Close
                                        render={
                                            <CloseButtonSlot
                                                variant="text"
                                                color="secondary"
                                                size="small"
                                                {...slotProps?.closeButton}
                                                disabled={!ownerState.dismissible || slotProps?.closeButton?.disabled}
                                                aria-label={labels.close}
                                                className={clsx(styles.closeButton, slotProps?.closeButton?.className)}
                                            >
                                                <Icon name="close" />
                                            </CloseButtonSlot>
                                        }
                                    />
                                )}
                            </BaseDialog.Popup>
                        </ViewportSlot>
                    </FieldContextReset>
                </BaseDialog.Portal>
            </Root>
        </>
    );
});
