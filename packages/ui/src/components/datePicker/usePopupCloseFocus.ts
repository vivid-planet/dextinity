import type { Popover } from "@base-ui/react/popover";
import { type KeyboardEvent, type RefObject, useRef } from "react";

const focusableSelector = "a[href], button, input, select, textarea, [tabindex]";

function isTabbable(element: HTMLElement) {
    return (
        element.tabIndex >= 0 &&
        !element.matches(":disabled, input[type='hidden'], [data-base-ui-focus-guard]") &&
        element.getClientRects().length > 0
    );
}

function tabbablesIn(root: ParentNode): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(focusableSelector)).filter(isTabbable);
}

function isPressOnTabbable({ target }: Event) {
    const pressed = target instanceof Element ? target.closest<HTMLElement>(focusableSelector) : null;
    return pressed != null && isTabbable(pressed);
}

/**
 * Where focus goes when a popup closes: to `finalFocus`, except in two cases.
 *
 * Tab from the last element of the popup closes it and moves focus to whatever follows its trigger, as if the popup sat right after the
 * trigger, or to the trigger when nothing follows. Base UI moves it past the positioner's anchor instead, and since the anchor is the
 * field box around the trigger, focus would land on the field's first input.
 *
 * A press on another button, input or link closes the popup and leaves focus to what was pressed, e.g. to the button that opens another
 * popup.
 */
export function usePopupCloseFocus({
    trigger,
    finalFocus,
    onOpenChange,
}: {
    trigger: HTMLElement | null;
    /** The element focused when the popup closes in any other way. */
    finalFocus: RefObject<HTMLElement | null>;
    onOpenChange: (open: boolean) => void;
}) {
    const isFocusMovedByUserRef = useRef(false);

    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== "Tab" || event.shiftKey || trigger == null) {
            return;
        }
        const popup = event.currentTarget;
        const inside = tabbablesIn(popup);
        if (inside[inside.length - 1] !== event.target) {
            return;
        }
        const next = tabbablesIn(trigger.ownerDocument).find(
            (element) => !popup.contains(element) && Boolean(trigger.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING),
        );
        event.preventDefault();
        isFocusMovedByUserRef.current = true;
        (next ?? trigger).focus();
        onOpenChange(false);
    };

    const handleOpenChange = (open: boolean, { reason, event }: Popover.Root.ChangeEventDetails) => {
        isFocusMovedByUserRef.current = reason === "outside-press" && isPressOnTabbable(event);
        onOpenChange(open);
    };

    const resolveFinalFocus = () => {
        if (isFocusMovedByUserRef.current) {
            isFocusMovedByUserRef.current = false;
            return false;
        }
        return finalFocus.current;
    };

    return { onKeyDown, onOpenChange: handleOpenChange, finalFocus: resolveFinalFocus };
}
