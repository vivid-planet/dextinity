import { type ChangeEvent, type ClipboardEvent, type InputHTMLAttributes, useMemo, useRef } from "react";

const foreignDecimalSigns = new Map([
    [".", ","],
    [",", "."],
]);

function getDecimalSign(locale: Intl.LocalesArgument) {
    return new Intl.NumberFormat(locale).formatToParts(0.1).find((part) => part.type === "decimal")?.value ?? ".";
}

/** Replaces the last foreign sign when up to two digits follow it. Three digits make it a group separator, as in `1,234`. */
function replaceForeignSign(text: string, foreignSign: string, decimalSign: string) {
    const position = text.lastIndexOf(foreignSign);
    const fraction = text.slice(position + 1);
    const isDecimalSign = position !== -1 && !text.includes(decimalSign) && /^\d{0,2}\D*$/.test(fraction);
    return isDecimalSign ? `${text.slice(0, position)}${decimalSign}${fraction}` : text;
}

/**
 * Lets the user enter the decimal sign of another locale: turns the comma of `8,20` into a dot in a locale that writes `8.20`, and the
 * other way round. Base UI would ignore it as a group separator and read `820`.
 */
export function useForeignDecimalSign({
    locale,
    onPaste,
}: {
    locale: Intl.LocalesArgument;
    onPaste: InputHTMLAttributes<HTMLInputElement>["onPaste"];
}) {
    const decimalSign = useMemo(() => getDecimalSign(locale), [locale]);
    const foreignSign = foreignDecimalSigns.get(decimalSign);
    const isForeignSignEntered = useRef(false);
    const isSignReplaced = useRef(false);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (foreignSign == null) {
            return;
        }
        const input = event.currentTarget;
        const { nativeEvent } = event;
        const typedText = nativeEvent instanceof InputEvent ? (nativeEvent.data ?? "") : "";
        if (typedText.includes(decimalSign)) {
            isForeignSignEntered.current = false;
            isSignReplaced.current = false;
        }
        const enteredText = isSignReplaced.current ? input.value.replace(decimalSign, foreignSign) : input.value;
        if (typedText.includes(foreignSign)) {
            isForeignSignEntered.current = true;
        } else if (!enteredText.includes(foreignSign)) {
            isForeignSignEntered.current = false;
        }
        const text = isForeignSignEntered.current ? replaceForeignSign(enteredText, foreignSign, decimalSign) : enteredText;
        isSignReplaced.current = text !== enteredText;

        if (text !== input.value) {
            const { selectionStart, selectionEnd } = input;
            input.value = text;
            input.setSelectionRange(selectionStart, selectionEnd);
        }
    };

    const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
        onPaste?.(event);

        const input = event.currentTarget;
        if (foreignSign == null || event.defaultPrevented || input.readOnly) {
            return;
        }
        const pastedNumber = event.clipboardData.getData("text/plain").replace(/[\p{Sc}\p{L}\s]/gu, "");
        isForeignSignEntered.current = pastedNumber.includes(foreignSign);
        isSignReplaced.current = false;

        if (replaceForeignSign(pastedNumber, foreignSign, decimalSign) !== pastedNumber) {
            event.preventDefault();
            input.setRangeText(pastedNumber, input.selectionStart ?? 0, input.selectionEnd ?? input.value.length, "end");
            input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromPaste" }));
        }
    };

    const handleValueCommitted = () => {
        isForeignSignEntered.current = false;
        isSignReplaced.current = false;
    };

    return { handleChange, handlePaste, handleValueCommitted };
}
