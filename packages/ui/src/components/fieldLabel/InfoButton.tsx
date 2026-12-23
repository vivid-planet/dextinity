import { type ComponentPropsWithRef, type ElementType, type ReactNode, useRef, useState } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Tooltip, type TooltipOpenChangeReason } from "../tooltip/Tooltip";

export const defaultInfoButtonLabel = "More information";

export type InfoButtonSlotElement = ElementType<{ type?: "button" }>;

interface InfoButtonProps<OwnerState, ButtonElement extends InfoButtonSlotElement> {
    info: ReactNode;
    /** Id of the hidden copy of the info, for the control's `aria-describedby`. */
    infoId: string;
    ButtonSlot: ElementType;
    /** Props of the button, including the class of the caller's `infoButton` slot, which styles it with the `infoButton` mixin. */
    buttonOwnProps: ComponentPropsWithRef<"button">;
    buttonSlotProps: SlotPropsValue<OwnerState, ButtonElement> | undefined;
    ownerState: OwnerState;
    IconSlot: ElementType;
    iconProps: object;
}

/**
 * The info button after a label. Hover, keyboard focus, and a tap show the info in a tooltip; a hidden copy of the text describes
 * the control and the button for assistive technology.
 */
export function InfoButton<OwnerState, ButtonElement extends InfoButtonSlotElement>({
    info,
    infoId,
    ButtonSlot,
    buttonOwnProps,
    buttonSlotProps,
    ownerState,
    IconSlot,
    iconProps,
}: InfoButtonProps<OwnerState, ButtonElement>) {
    const [open, setOpen] = useState(false);
    const pointerTypeRef = useRef<string | undefined>(undefined);
    const openedByTapRef = useRef(false);

    const handleOpenChange = (nextOpen: boolean, { reason }: { reason: TooltipOpenChangeReason }) => {
        // After a tap, the browser sends emulated mouse events that end in a mouseleave, which would close the tooltip right away
        if (!nextOpen && openedByTapRef.current && reason === "trigger-hover") {
            return;
        }
        openedByTapRef.current = false;
        setOpen(nextOpen);
    };

    // A tap on a touch screen neither hovers nor focuses the button visibly, so a press opens the tooltip as well
    const ownProps: ComponentPropsWithRef<"button"> = {
        type: "button",
        "aria-describedby": infoId,
        onPointerDown: (event) => {
            pointerTypeRef.current = event.pointerType;
        },
        onClick: () => {
            openedByTapRef.current = pointerTypeRef.current === "touch" || pointerTypeRef.current === "pen";
            setOpen(true);
        },
    };
    const buttonProps = resolveSlotProps<OwnerState, ButtonElement, "button">({
        ownProps: { ...buttonOwnProps, ...ownProps },
        slotProps: buttonSlotProps,
        ownerState,
    });

    return (
        <>
            <Tooltip content={info} open={open} onOpenChange={handleOpenChange} closeOnClick={false}>
                <ButtonSlot {...buttonProps}>
                    <IconSlot {...iconProps} />
                </ButtonSlot>
            </Tooltip>
            <span id={infoId} hidden>
                {info}
            </span>
        </>
    );
}
