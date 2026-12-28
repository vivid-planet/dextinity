import { forwardRef, type KeyboardEvent, useRef, useState } from "react";

import { useMergedRef } from "../../utils/useMergedRef";
import { ControlFrame, type PureControlProps, useControlState } from "../field/ControlFrame";
import type { FieldOwnerState } from "../field/Field";
import { Icon } from "../icon/Icon";
import { formatTime, parseIsoTime, type TimeOfDay, toIsoTime, validTimeLimit } from "./dateValues";
import styles from "./TimePicker.module.scss";
import { TimePopover } from "./TimePopover";
import { defaultTimeInputErrorLabels, readTypedTime, type TimeInputErrorLabels } from "./typedDay";
import { useFormReset } from "./useFormReset";
import { useRejectedTextReread, useTextDraft } from "./useTextDraft";

/**
 * Texts of the time picker, for translation.
 */
export interface TimePickerLabels extends TimeInputErrorLabels {
    /** Accessible name of the button that opens the list of times. */
    openTimeList: string;
    /** Accessible name of the button that removes the value. */
    clear: string;
}

const defaultTimePickerLabels: TimePickerLabels = {
    ...defaultTimeInputErrorLabels,
    openTimeList: "Choose time",
    clear: "Clear",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TimePickerOwnerState = FieldOwnerState & {
    clearable: boolean;
};

/**
 * The options shared by the time pickers.
 */
export interface TimePickerListProps {
    /** The earliest time that can be chosen, as `HH:mm`. The list of times starts at it and counts its steps from it. */
    min?: string;
    /** The latest time that can be chosen, as `HH:mm`. */
    max?: string;
    /** Disables times in addition to `min` and `max`, e.g. a lunch break. Called with each time as `HH:mm`. */
    isTimeDisabled?: (time: string) => boolean;
    /**
     * Minutes between two times in the list of times. Any other time can still be typed.
     *
     * @defaultValue `15`
     */
    timeStep?: number;
    /**
     * The locale that formats the times, e.g. `de-AT`. A locale whose AM and PM can't be typed uses the 24-hour clock.
     *
     * @defaultValue the browser's locale
     */
    locale?: string;
    /**
     * Shows a button that removes the value while there is one.
     *
     * @defaultValue `false`
     */
    clearable?: boolean;
}

export interface TimePickerProps extends TimePickerListProps, PureControlProps {
    /** Field name. Describes the data, not the UI. */
    name: string;
    /**
     * The time of day as `HH:mm` on the 24-hour clock, without a time zone, or `null` for none. A value that `min`, `max`, or
     * `isTimeDisabled` doesn't allow shows no error; validate it in the form. Always controlled.
     */
    value: string | null;
    /** Called with the new time as `HH:mm`, or `null` when the value is removed. */
    onChange: (value: string | null) => void;
    /** Shown while there is no value, e.g. the expected format. */
    placeholder?: string;
    /** Texts of the buttons and the error messages, for translation. */
    labels?: Partial<TimePickerLabels>;
}

/**
 * A time of day, typed or chosen from a list of times. Typed text that can't be used shows an error and leaves the value unchanged. To
 * discard it from code, reset the surrounding form or render the picker with a new `key`.
 */
export const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>(function TimePicker(
    {
        disabled: disabledProp,
        readOnly: readOnlyProp,
        name,
        value,
        onChange,
        min: minProp,
        max: maxProp,
        isTimeDisabled,
        timeStep = 15,
        locale,
        clearable,
        placeholder,
        labels: labelsProp,
        id,
        className,
        style,
        ...ariaProps
    },
    ref,
) {
    const labels = { ...defaultTimePickerLabels, ...labelsProp };
    const min = validTimeLimit(minProp);
    const max = validTimeLimit(maxProp);
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const setInputRef = useMergedRef(inputRef, ref);

    const time = parseIsoTime(value);
    const draft = useTextDraft(time == null ? "" : formatTime(time, locale), (text) => {
        const typed = readTypedTime(text, { locale, min, max, isTimeDisabled, labels });
        return typed.error != null ? { error: typed.error } : { apply: () => onChange(typed.time == null ? null : toIsoTime(typed.time)) };
    });
    const isResetPendingRef = useFormReset(inputRef, draft.reset);
    useRejectedTextReread([draft], isResetPendingRef);
    const { disabled, readOnly } = useControlState(disabledProp, readOnlyProp);
    const editable = !disabled && !readOnly;

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            draft.commit();
        } else if (event.key === "Escape" && draft.hasDraft) {
            event.stopPropagation();
            draft.reset();
        } else if (event.key === "ArrowDown" && event.altKey && editable) {
            event.preventDefault();
            draft.commit();
            setOpen(true);
        }
    };

    return (
        <ControlFrame
            controlName="TimePicker"
            {...ariaProps}
            id={id}
            disabled={disabledProp}
            readOnly={readOnlyProp}
            error={draft.error}
            errorInput={inputRef}
            className={className}
            style={style}
        >
            {(control, { nameId }) => (
                <>
                    <input
                        {...control}
                        ref={setInputRef}
                        type="text"
                        autoComplete="off"
                        className={styles.input}
                        value={draft.text}
                        placeholder={placeholder}
                        onChange={draft.onChange}
                        onBlur={draft.commit}
                        onKeyDown={onKeyDown}
                    />
                    <input type="hidden" name={name} value={time == null ? "" : toIsoTime(time)} disabled={disabled} />
                    {clearable && editable && time != null && (
                        <button
                            type="button"
                            className={styles.clear}
                            aria-label={labels.clear}
                            onClick={() => {
                                draft.reset();
                                onChange(null);
                                inputRef.current?.focus();
                            }}
                        >
                            <Icon name="close" />
                        </button>
                    )}
                    <TimePopover
                        open={open}
                        onOpenChange={(nextOpen) => {
                            draft.commit();
                            setOpen(nextOpen);
                        }}
                        value={time}
                        onSelect={(chosen: TimeOfDay) => {
                            draft.reset();
                            onChange(toIsoTime(chosen));
                            setOpen(false);
                        }}
                        isTimeDisabled={(timeOfDay) => isTimeDisabled?.(toIsoTime(timeOfDay)) === true}
                        step={timeStep}
                        min={min}
                        max={max}
                        locale={locale}
                        triggerLabel={labels.openTimeList}
                        triggerClassName={styles.trigger}
                        disabled={!editable}
                        finalFocus={inputRef}
                        labelledBy={nameId}
                    />
                </>
            )}
        </ControlFrame>
    );
});
