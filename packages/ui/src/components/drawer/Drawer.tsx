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
import styles from "./Drawer.module.scss";

type DrawerWidth = "default" | "large";
type BackdropElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Backdrop>>;
type TitleElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Title>>;
type DescriptionElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Description>>;
type CloseButtonElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "size" | "aria-label">>;

const defaultLabels = {
    close: "Close",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type DrawerOwnerState = {
    width: DrawerWidth;
    modal: boolean;
};

interface DrawerSlots<
    Backdrop extends BackdropElement,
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

export interface DrawerSlotProps<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
> {
    /** Props for the `backdrop` slot, which dims the page behind a modal drawer. */
    backdrop?: SlotPropsValue<DrawerOwnerState, Backdrop>;
    /** Props for the `header` slot. */
    header?: SlotPropsValue<DrawerOwnerState, Header>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<DrawerOwnerState, Title>;
    /** Props for the `description` slot. */
    description?: SlotPropsValue<DrawerOwnerState, Description>;
    /** Props for the `closeButton` slot. */
    closeButton?: Partial<Omit<ComponentPropsWithRef<CloseButton>, "className">> & { className?: string };
    /** Props for the `body` slot. */
    body?: SlotPropsValue<DrawerOwnerState, Body>;
    /** Props for the `footer` slot. */
    footer?: SlotPropsValue<DrawerOwnerState, Footer>;
}

export interface DrawerProps<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** Whether the drawer is open. */
    open: boolean;
    /** Called when the close button or Escape requests to close the drawer; for a modal drawer, also a click on the backdrop. */
    onOpenChange: (open: boolean) => void;
    /** What the drawer edits or shows, e.g. "Edit redirect". */
    title: string;
    /** A sentence under the title. */
    description?: string;
    /** The actions, as `Button`s, at the bottom. */
    footer?: ReactNode;
    /**
     * `default` (420 px) or `large` (560 px). On narrow screens the drawer takes the full width.
     *
     * @defaultValue `"default"`
     */
    width?: DrawerWidth;
    /**
     * Dims the page and blocks it while the drawer is open. Without it, the page next to the drawer stays usable, e.g. to
     * pick another row of a list.
     *
     * @defaultValue `false`
     */
    modal?: boolean;
    /** The element focused when the drawer opens. Without it, the first focusable element gets focus. */
    initialFocus?: RefObject<HTMLElement | null>;
    /** Built-in texts, e.g. the close button's accessible name. */
    labels?: Partial<typeof defaultLabels>;
    /** The content, usually a form. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: DrawerSlots<Backdrop, Header, Title, Description, CloseButton, Body, Footer>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: DrawerSlotProps<Backdrop, Header, Title, Description, CloseButton, Body, Footer>;
}

/**
 * A panel at the right edge for editing next to a list, e.g. a redirect. The list stays visible.
 */
export const Drawer: <
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
    Header extends ElementType = "div",
    Title extends TitleElement = typeof BaseDialog.Title,
    Description extends DescriptionElement = typeof BaseDialog.Description,
    CloseButton extends CloseButtonElement = JSXElementConstructor<IconButtonProps>,
    Body extends ElementType = "div",
    Footer extends ElementType = "div",
>(
    props: DrawerProps<Backdrop, Header, Title, Description, CloseButton, Body, Footer> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Drawer<
    Backdrop extends BackdropElement = typeof BaseDialog.Backdrop,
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
        width = "default",
        modal = false,
        initialFocus,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: DrawerProps<Backdrop, Header, Title, Description, CloseButton, Body, Footer>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: DrawerOwnerState = { width, modal };
    const labels = { ...defaultLabels, ...labelsProp };
    const { anchorRef, container } = useThemePortalContainer<HTMLSpanElement>();

    const BackdropSlot: ElementType = slots?.backdrop ?? BaseDialog.Backdrop;
    const HeaderSlot: ElementType = slots?.header ?? "div";
    const TitleSlot: ElementType = slots?.title ?? BaseDialog.Title;
    const DescriptionSlot: ElementType = slots?.description ?? BaseDialog.Description;
    const CloseButtonSlot: ElementType = slots?.closeButton ?? IconButton;
    const BodySlot: ElementType = slots?.body ?? "div";
    const FooterSlot: ElementType = slots?.footer ?? "div";

    const backdropProps = resolveSlotProps<DrawerOwnerState, Backdrop, typeof BaseDialog.Backdrop>({
        ownProps: { className: styles.backdrop },
        slotProps: slotProps?.backdrop,
        ownerState,
    });
    const headerProps = resolveSlotProps<DrawerOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const titleProps = resolveSlotProps<DrawerOwnerState, Title, typeof BaseDialog.Title>({
        ownProps: { className: styles.title, children: title },
        slotProps: slotProps?.title,
        ownerState,
    });
    const descriptionProps = resolveSlotProps<DrawerOwnerState, Description, typeof BaseDialog.Description>({
        ownProps: { className: styles.description, children: description },
        slotProps: slotProps?.description,
        ownerState,
    });
    const bodyProps = resolveSlotProps<DrawerOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });
    const footerProps = resolveSlotProps<DrawerOwnerState, Footer, "div">({
        ownProps: { className: styles.footer },
        slotProps: slotProps?.footer,
        ownerState,
    });

    return (
        <>
            <span ref={anchorRef} hidden />
            <BaseDialog.Root
                open={open}
                onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
                modal={ownerState.modal}
                disablePointerDismissal={!ownerState.modal}
            >
                <BaseDialog.Portal container={container}>
                    <FieldContextReset>
                        {ownerState.modal && <BackdropSlot {...backdropProps} />}
                        <BaseDialog.Popup
                            {...restProps}
                            ref={ref}
                            initialFocus={initialFocus}
                            data-width={ownerState.width}
                            data-modal={ownerState.modal ? "" : undefined}
                            className={clsx(styles.root, className)}
                        >
                            <HeaderSlot {...headerProps}>
                                <TitleSlot {...titleProps} />
                                {description != null && <DescriptionSlot {...descriptionProps} />}
                            </HeaderSlot>
                            <BodySlot {...bodyProps}>{children}</BodySlot>
                            {footer != null && <FooterSlot {...footerProps}>{footer}</FooterSlot>}
                            <BaseDialog.Close
                                render={
                                    <CloseButtonSlot
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        {...slotProps?.closeButton}
                                        aria-label={labels.close}
                                        className={clsx(styles.closeButton, slotProps?.closeButton?.className)}
                                    >
                                        <Icon name="close" />
                                    </CloseButtonSlot>
                                }
                            />
                        </BaseDialog.Popup>
                    </FieldContextReset>
                </BaseDialog.Portal>
            </BaseDialog.Root>
        </>
    );
});
