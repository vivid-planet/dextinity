import { clsx } from "clsx";
import { forwardRef, type KeyboardEvent, useId, useRef, useState } from "react";

import { useMergedRef } from "../../utils/useMergedRef";
import { ControlFrame, type PureControlProps, useControlState } from "../field/ControlFrame";
import type { FieldOwnerState } from "../field/Field";
import { Icon } from "../icon/Icon";
import { formatTime, parseIsoTime, type TimeOfDay, toIsoTime, validTimeLimit } from "./dateValues";
import type { TimePickerListProps } from "./TimePicker";
import { TimePopover } from "./TimePopover";
import { isTimeInOrder, type TimeRangePosition } from "./timeRange";
import styles from "./TimeRangePicker.module.scss";
import { defaultTimeInputErrorLabels, readTypedTime, type TimeInputErrorLabels } from "./typedDay";
import { useFormReset } from "./useFormReset";
import { type TextReading, useRejectedTextReread, useTextDraft } from "./useTextDraft";

/**
 * A range of times of day as `HH:mm` on the 24-hour clock, both ends inclusive. An end is `null` while it isn't set.
 */
export interface TimeRange {
    start: string | null;
    end: string | null;
}

/**
 * Texts of the time range picker, for translation.
 */
export interface TimeRangePickerLabels extends TimeInputErrorLabels {
    /** Accessible name of the start input, read after the field's label. */
    start: string;
    /** Accessible name of the end input, read after the field's label. */
    end: string;
    /** Accessible name of the button that opens the list of start times. */
    openStartTimeList: string;
    /** Accessible name of the button that opens the list of end times. */
    openEndTimeList: string;
    /** Accessible name of the button that removes the value. */
    clear: string;
    /** Shown for a typed end before the start. */
    endBeforeStart: string;
}

const defaultLabels: TimeRangePickerLabels = {
    ...defaultTimeInputErrorLabels,
    start: "Start",
    end: "End",
    openStartTimeList: "Choose start time",
    openEndTimeList: "Choose end time",
    clear: "Clear",
    endBeforeStart: "The end is before the start.",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TimeRangePickerOwnerState = FieldOwnerState & {
    clearable: boolean;
};

export interface TimeRangePickerProps extends Omit<TimePickerListProps, "isTimeDisabled">, PureControlProps {
    /** Field name. Describes the data, not the UI. */
    name: string;
    /** The range, or `null` for none. Always controlled. */
    value: TimeRange | null;
    /** Called with the new range, or `null` when both ends are removed; set `value` from it. A range never ends before it starts. */
    onChange: (value: TimeRange | null) => void;
    /**
     * Disables times in addition to `min` and `max`, e.g. a lunch break. Called with each time as `HH:mm` and the end it would be:
     * `"start"` or `"end"`. A `value` it disables shows no error; validate the value in the form.
     */
    isTimeDisabled?: (time: string, position: TimeRangePosition) => boolean;
    /** Shown in each input while it is empty, e.g. the expected format. */
    placeholder?: string;
    /** Texts of the inputs, the buttons, and the error messages, for translation. */
    labels?: Partial<TimeRangePickerLabels>;
}

/**
 * A range of times of day, typed in the locale's format or chosen in a list of times for each end. Typed text is read on blur or Enter;
 * text that is no valid time, a time that can't be chosen, or an end before the start stays in its input with an error and leaves the
 * value unchanged until it is corrected, or until the other end or the rules change to allow it. In the lists, the times that would end
 * the range before it starts are disabled. Resetting the surrounding form discards the typed text; to discard it from code, render the
 * picker with a new `key`.
 */
export const TimeRangePicker = forwardRef<HTMLInputElement, TimeRangePickerProps>(function TimeRangePicker(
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
    const labels = { ...defaultLabels, ...labelsProp };
    const min = validTimeLimit(minProp);
    const max = validTimeLimit(maxProp);
    const generatedId = useId();
    const startLabelId = `${generatedId}start`;
    const endLabelId = `${generatedId}end`;
    const [openList, setOpenList] = useState<TimeRangePosition | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const setInputRef = useMergedRef(inputRef, ref);

    const start = parseIsoTime(value?.start);
    const end = parseIsoTime(value?.end);
    const { disabled, readOnly } = useControlState(disabledProp, readOnlyProp);
    const editable = !disabled && !readOnly;

    const readTypedText = (text: string, position: TimeRangePosition) =>
        readTypedTime(text, { locale, min, max, isTimeDisabled: isTimeDisabled && ((time) => isTimeDisabled(time, position)), labels });

    const readTime = (
        text: string,
        position: TimeRangePosition,
        otherDraft: { text: string; error: string | undefined; reset: () => void },
    ): TextReading => {
        const typed = readTypedText(text, position);
        if (typed.error != null) {
            return { error: typed.error };
        }
        const otherPosition = position === "start" ? "end" : "start";
        const otherTypedTime = otherDraft.error == null ? undefined : readTypedText(otherDraft.text, otherPosition).time;
        const otherTime = otherTypedTime === undefined ? (position === "start" ? end : start) : otherTypedTime;
        if (typed.time != null && !isTimeInOrder(typed.time, position, otherTime)) {
            return { error: labels.endBeforeStart };
        }
        const nextStart = position === "start" ? typed.time : otherTime;
        const nextEnd = position === "start" ? otherTime : typed.time;
        return {
            apply: () => {
                if (otherTypedTime !== undefined) {
                    otherDraft.reset();
                }
                onChange(
                    nextStart == null && nextEnd == null
                        ? null
                        : { start: nextStart == null ? null : toIsoTime(nextStart), end: nextEnd == null ? null : toIsoTime(nextEnd) },
                );
            },
        };
    };
    const startDraft = useTextDraft(start == null ? "" : formatTime(start, locale), (text) => readTime(text, "start", endDraft));
    const endDraft = useTextDraft(end == null ? "" : formatTime(end, locale), (text) => readTime(text, "end", startDraft));
    useRejectedTextReread([startDraft, endDraft]);
    useFormReset(inputRef, () => {
        startDraft.reset();
        endDraft.reset();
    });

    const draftError = startDraft.error ?? endDraft.error;

    const onKeyDown = (draft: typeof startDraft, position: TimeRangePosition) => (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            draft.commit();
        } else if (event.key === "Escape" && draft.hasDraft) {
            event.stopPropagation();
            draft.reset();
        } else if (event.key === "ArrowDown" && event.altKey && editable) {
            event.preventDefault();
            draft.commit();
            setOpenList(position);
        }
    };

    const chooseTime = (position: TimeRangePosition, time: TimeOfDay) => {
        (position === "start" ? startDraft : endDraft).reset();
        const nextStart = position === "start" ? time : start;
        const nextEnd = position === "end" ? time : end;
        onChange({ start: nextStart == null ? null : toIsoTime(nextStart), end: nextEnd == null ? null : toIsoTime(nextEnd) });
        setOpenList(null);
    };

    const timeList = (position: TimeRangePosition, nameId: string | undefined) => {
        const isStart = position === "start";
        return (
            <TimePopover
                open={openList === position}
                onOpenChange={(nextOpen) => {
                    startDraft.commit();
                    endDraft.commit();
                    setOpenList(nextOpen ? position : null);
                }}
                value={isStart ? start : end}
                onSelect={(time) => chooseTime(position, time)}
                isTimeDisabled={(time) =>
                    isTimeDisabled?.(toIsoTime(time), position) === true || !isTimeInOrder(time, position, isStart ? end : start)
                }
                step={timeStep}
                min={min}
                max={max}
                locale={locale}
                triggerLabel={isStart ? labels.openStartTimeList : labels.openEndTimeList}
                triggerClassName={isStart ? styles.startTrigger : styles.trigger}
                disabled={!editable}
                finalFocus={isStart ? inputRef : endInputRef}
                labelledBy={clsx(nameId, isStart ? startLabelId : endLabelId)}
                isAnchoredToTrigger={isStart}
            />
        );
    };

    return (
        <ControlFrame
            controlName="TimeRangePicker"
            {...ariaProps}
            id={id}
            disabled={disabledProp}
            readOnly={readOnlyProp}
            error={draftError}
            errorInput={startDraft.error != null ? inputRef : endInputRef}
            className={className}
            style={style}
        >
            {(control, { nameId }) => (
                <>
                    <span id={startLabelId} hidden>
                        {labels.start}
                    </span>
                    <span id={endLabelId} hidden>
                        {labels.end}
                    </span>
                    <input
                        {...control}
                        ref={setInputRef}
                        type="text"
                        autoComplete="off"
                        className={styles.input}
                        value={startDraft.text}
                        placeholder={placeholder}
                        aria-labelledby={clsx(nameId, startLabelId)}
                        onChange={startDraft.onChange}
                        onBlur={startDraft.commit}
                        onKeyDown={onKeyDown(startDraft, "start")}
                    />
                    {timeList("start", nameId)}
                    <Icon name="arrow-right" className={styles.separator} />
                    <input
                        ref={endInputRef}
                        type="text"
                        autoComplete="off"
                        className={styles.input}
                        value={endDraft.text}
                        placeholder={placeholder}
                        disabled={control.disabled}
                        readOnly={control.readOnly}
                        aria-labelledby={clsx(nameId, endLabelId)}
                        aria-describedby={control["aria-describedby"]}
                        aria-invalid={control["aria-invalid"]}
                        aria-required={control["aria-required"]}
                        required={control.required}
                        onChange={endDraft.onChange}
                        onBlur={endDraft.commit}
                        onKeyDown={onKeyDown(endDraft, "end")}
                    />
                    <input type="hidden" name={`${name}.start`} value={start == null ? "" : toIsoTime(start)} />
                    <input type="hidden" name={`${name}.end`} value={end == null ? "" : toIsoTime(end)} />
                    {clearable && editable && (start != null || end != null) && (
                        <button
                            type="button"
                            className={styles.clear}
                            aria-label={labels.clear}
                            onClick={() => {
                                startDraft.reset();
                                endDraft.reset();
                                onChange(null);
                                inputRef.current?.focus();
                            }}
                        >
                            <Icon name="close" />
                        </button>
                    )}
                    {timeList("end", nameId)}
                </>
            )}
        </ControlFrame>
    );
});
