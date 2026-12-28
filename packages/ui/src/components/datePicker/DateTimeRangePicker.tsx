import { clsx } from "clsx";
import { forwardRef, type KeyboardEvent, useId, useRef, useState } from "react";

import { useMergedRef } from "../../utils/useMergedRef";
import { ControlFrame, type PureControlProps, useControlState } from "../field/ControlFrame";
import type { FieldOwnerState } from "../field/Field";
import { Icon } from "../icon/Icon";
import { CalendarPopover } from "./CalendarPopover";
import type { DatePickerCalendarProps } from "./DatePicker";
import { type DateRangePosition, disabledDayBetween, disabledRangeDay, disabledRangeEnd } from "./dateRange";
import { type DateRangePickerLabels, defaultDateRangePickerLabels } from "./DateRangePicker";
import styles from "./DateTimeRangePicker.module.scss";
import {
    formatDate,
    formatTime,
    type IsoDate,
    isWithin,
    joinDateTime,
    localeWeekStart,
    parseTime,
    splitDateTime,
    type TimeOfDay,
} from "./dateValues";
import { TimePopover } from "./TimePopover";
import { invalidTimeMessage, readTypedDay } from "./typedDay";
import { useFormReset } from "./useFormReset";
import { type TextReading, useRejectedTextReread, useTextDraft } from "./useTextDraft";

/**
 * A range of instants as ISO 8601 date-times, e.g. `2026-11-06T08:30:00.000Z`. An end is `null` while it isn't set.
 */
export interface DateTimeRange {
    start: string | null;
    end: string | null;
}

/**
 * Texts of the date and time range picker, for translation.
 */
export interface DateTimeRangePickerLabels extends DateRangePickerLabels {
    /** Accessible name of the time inputs, read after the field's label and the name of their end. */
    time: string;
    /** Accessible name of the button that opens the list of times of the start. */
    openStartTimeList: string;
    /** Accessible name of the button that opens the list of times of the end. */
    openEndTimeList: string;
}

const defaultLabels: DateTimeRangePickerLabels = {
    ...defaultDateRangePickerLabels,
    time: "Time",
    openStartTimeList: "Choose start time",
    openEndTimeList: "Choose end time",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type DateTimeRangePickerOwnerState = FieldOwnerState & {
    clearable: boolean;
};

export interface DateTimeRangePickerProps extends Omit<DatePickerCalendarProps, "isDateDisabled">, PureControlProps {
    /** Field name. Describes the data, not the UI. */
    name: string;
    /** The range, or `null` for none. Its ends are shown and edited in the local time zone. Always controlled. */
    value: DateTimeRange | null;
    /**
     * Called with the new range, its ends as ISO 8601 date-times in UTC, or `null` when both ends are removed; set `value` from it. A
     * range never ends before it starts.
     */
    onChange: (value: DateTimeRange | null) => void;
    /**
     * Disables days in addition to `min` and `max`, e.g. weekends or holidays. Called with each day as `YYYY-MM-DD` and where it would lie
     * in the range: `"start"`, `"end"`, or `"between"` for the days strictly between the ends. A rule that ignores the position therefore
     * also disables every range that contains a disabled day; return `false` for `"between"` to allow such ranges. A `value` it disables
     * shows no error; validate the value in the form.
     */
    isDateDisabled?: (date: string, position: DateRangePosition) => boolean;
    /**
     * The locale that formats and reads typed dates and times, and names months and weekdays, e.g. `de-AT`. Dates always use the Gregorian
     * calendar and the digits 0–9. Times use the digits 0–9, and the 24-hour clock where the locale writes AM and PM in a form that can't
     * be typed.
     *
     * @defaultValue the browser's locale
     */
    locale?: string;
    /** Shown in each date input while it is empty, e.g. the expected format. */
    placeholder?: string;
    /** Shown in each time input while it is empty. */
    timePlaceholder?: string;
    /**
     * Minutes between two times in the lists of times. Any other time can still be typed.
     *
     * @defaultValue `15`
     */
    timeStep?: number;
    /**
     * How many months the calendar shows side by side.
     *
     * @defaultValue `2`
     */
    months?: 1 | 2;
    /** Texts of the inputs, the buttons, and the calendar, for translation. */
    labels?: Partial<DateTimeRangePickerLabels>;
}

type RangeEnd = "start" | "end";

type PendingTimes = Record<RangeEnd, { time: TimeOfDay; value: string | null } | null>;

const midnight: TimeOfDay = { hours: 0, minutes: 0 };

const noPendingTimes: PendingTimes = { start: null, end: null };

function isEndBeforeStart({ start, end }: DateTimeRange) {
    return start != null && end != null && Date.parse(end) < Date.parse(start);
}

/**
 * A range of days with a time of day at each end, typed in the locale's format or chosen in a calendar and in lists of times. In the
 * calendar, the first click chooses the start day, the second the end day; with only a start that can be chosen, the first click chooses
 * the end day. Choosing a day keeps the time of its end; without one, the time is midnight, and an end on the start's day without a later
 * time gets the start's time. A time typed before its end has a day is used once the day is chosen. Typed text is read on blur or Enter;
 * text that can't be read, a day that can't be chosen, or an end before the start stays in its input with an error and leaves the value
 * unchanged until it is corrected, or until the other end or the rules change to allow it. Resetting the surrounding form discards the
 * typed text; to discard it from code, render the picker with a new `key`.
 */
export const DateTimeRangePicker = forwardRef<HTMLInputElement, DateTimeRangePickerProps>(function DateTimeRangePicker(
    {
        disabled: disabledProp,
        readOnly: readOnlyProp,
        name,
        value,
        onChange,
        min,
        max,
        isDateDisabled,
        locale,
        weekStartsOn,
        clearable,
        placeholder,
        timePlaceholder,
        timeStep = 15,
        months = 2,
        labels: labelsProp,
        id,
        className,
        style,
        ...ariaProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const generatedId = useId();
    const startLabelId = `${generatedId}start`;
    const endLabelId = `${generatedId}end`;
    const timeLabelId = `${generatedId}time`;
    const [open, setOpen] = useState(false);
    const [openTimeList, setOpenTimeList] = useState<RangeEnd | null>(null);
    // The start day chosen in the calendar, until the end day is chosen too
    const [pendingStart, setPendingStart] = useState<IsoDate | null>(null);
    // Times typed or chosen before their end has a day, used once it has one
    const [pendingTimes, setPendingTimes] = useState<PendingTimes>(noPendingTimes);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const endInputRef = useRef<HTMLInputElement>(null);
    const startTimeInputRef = useRef<HTMLInputElement>(null);
    const endTimeInputRef = useRef<HTMLInputElement>(null);
    const setInputRef = useMergedRef(inputRef, ref);

    const current = { start: splitDateTime(value?.start), end: splitDateTime(value?.end) };
    const instants: DateTimeRange = {
        start: current.start == null ? null : (value?.start ?? null),
        end: current.end == null ? null : (value?.end ?? null),
    };
    const isPendingTimeStale = (position: RangeEnd) => pendingTimes[position] != null && pendingTimes[position].value !== (value?.[position] ?? null);
    if (isPendingTimeStale("start") || isPendingTimeStale("end")) {
        setPendingTimes({
            start: isPendingTimeStale("start") ? null : pendingTimes.start,
            end: isPendingTimeStale("end") ? null : pendingTimes.end,
        });
    }
    const dateOf = (position: RangeEnd) => current[position]?.date ?? null;
    const timeOf = (position: RangeEnd) => current[position]?.time ?? pendingTimes[position]?.time ?? null;
    const { disabled, readOnly } = useControlState(disabledProp, readOnlyProp);
    const editable = !disabled && !readOnly;

    const setPendingTime = (position: RangeEnd, time: TimeOfDay | null) =>
        setPendingTimes((previous) => ({ ...previous, [position]: time == null ? null : { time, value: value?.[position] ?? null } }));

    const change = (next: DateTimeRange) => onChange(next.start == null && next.end == null ? null : next);

    const readTypedText = (text: string) => readTypedDay(text, { locale, min, max, isDateDisabled: undefined, labels });

    const readDate = (text: string, position: RangeEnd, otherDraft: { text: string; error: string | undefined; reset: () => void }): TextReading => {
        const typed = readTypedText(text);
        if (typed.error != null) {
            return { error: typed.error };
        }
        const otherPosition: RangeEnd = position === "start" ? "end" : "start";
        const otherTypedDay = otherDraft.error == null ? undefined : readTypedText(otherDraft.text).day;
        const otherDay = otherTypedDay === undefined ? dateOf(otherPosition) : otherTypedDay;
        const days = position === "start" ? { start: typed.day, end: otherDay } : { start: otherDay, end: typed.day };
        const typedDays = [typed.day, otherTypedDay];
        const disabledDay = disabledRangeDay(
            days,
            isDateDisabled && ((date, dayPosition) => (dayPosition === "between" || typedDays.includes(date)) && isDateDisabled(date, dayPosition)),
        );
        if (disabledDay != null) {
            const formattedDay = formatDate(disabledDay.date, locale);
            if (disabledDay.position === "between") {
                return { error: labels.rangeIncludesDisabledDate(formattedDay) };
            }
            if (disabledDay.position === position) {
                return { error: labels.dateDisabled(formattedDay) };
            }
            return { error: disabledDay.position === "start" ? labels.dateDisabledAsStart(formattedDay) : labels.dateDisabledAsEnd(formattedDay) };
        }
        const instantAt = (day: IsoDate | null, end: RangeEnd) => (day == null ? null : joinDateTime(day, timeOf(end) ?? midnight));
        const typedInstant = instantAt(typed.day, position);
        const otherInstant = otherTypedDay === undefined ? instants[otherPosition] : instantAt(otherTypedDay, otherPosition);
        const next = position === "start" ? { start: typedInstant, end: otherInstant } : { start: otherInstant, end: typedInstant };
        if ((days.start != null && days.end != null && days.end < days.start) || isEndBeforeStart(next)) {
            return { error: labels.endBeforeStart };
        }
        return {
            apply: () => {
                if (typed.day == null) {
                    setPendingTime(position, null);
                }
                if (otherTypedDay !== undefined) {
                    otherDraft.reset();
                    if (otherTypedDay == null) {
                        setPendingTime(otherPosition, null);
                    }
                }
                change(next);
            },
        };
    };

    const readTime = (text: string, position: RangeEnd): TextReading => {
        const date = dateOf(position);
        if (text.trim() === "" && date == null) {
            return { apply: () => setPendingTime(position, null) };
        }
        const parsed = text.trim() === "" ? midnight : parseTime(text);
        if (parsed == null) {
            return { error: invalidTimeMessage(locale, labels) };
        }
        if (date == null) {
            return { apply: () => setPendingTime(position, parsed) };
        }
        const next = { ...instants, [position]: joinDateTime(date, parsed) };
        return isEndBeforeStart(next) ? { error: labels.endBeforeStart } : { apply: () => change(next) };
    };

    const formattedDate = (position: RangeEnd) => {
        const date = dateOf(position);
        return date == null ? "" : formatDate(date, locale);
    };
    const formattedTime = (position: RangeEnd) => {
        const time = timeOf(position);
        return time == null ? "" : formatTime(time, locale);
    };
    const startDateDraft = useTextDraft(formattedDate("start"), (text) => readDate(text, "start", endDateDraft));
    const endDateDraft = useTextDraft(formattedDate("end"), (text) => readDate(text, "end", startDateDraft));
    const startTimeDraft = useTextDraft(formattedTime("start"), (text) => readTime(text, "start"));
    const endTimeDraft = useTextDraft(formattedTime("end"), (text) => readTime(text, "end"));
    const drafts = [startDateDraft, endDateDraft, startTimeDraft, endTimeDraft];
    const commitDrafts = () => {
        for (const draft of drafts) {
            draft.commit();
        }
    };
    const resetDrafts = () => {
        for (const draft of drafts) {
            draft.reset();
        }
    };
    const isResetPendingRef = useFormReset(inputRef, () => {
        resetDrafts();
        setPendingStart(null);
        setPendingTimes(noPendingTimes);
    });
    useRejectedTextReread(drafts, isResetPendingRef);

    const start = dateOf("start");
    const end = dateOf("end");
    const canBeChosenAsStart = (day: IsoDate) => isWithin(day, min, max) && disabledRangeEnd({ start: day, end: null }, isDateDisabled) == null;
    const startAwaitingEnd = pendingStart ?? (end == null && start != null && canBeChosenAsStart(start) ? start : null);
    const disabledDayBetweenStartAwaitingEndAnd =
        startAwaitingEnd == null || isDateDisabled == null ? undefined : disabledDayBetween(startAwaitingEnd, isDateDisabled);
    const isCalendarDayDisabled = (day: IsoDate) =>
        disabledRangeEnd(
            startAwaitingEnd == null
                ? { start: day, end: null }
                : day < startAwaitingEnd
                  ? { start: day, end: startAwaitingEnd }
                  : { start: startAwaitingEnd, end: day },
            isDateDisabled,
        ) != null || disabledDayBetweenStartAwaitingEndAnd?.(day) !== undefined;

    const chooseDays = (firstDay: IsoDate, secondDay: IsoDate) => {
        const [startDay, endDay] = secondDay < firstDay ? [secondDay, firstDay] : [firstDay, secondDay];
        const startInstant = joinDateTime(startDay, timeOf("start") ?? midnight);
        const endInstant = joinDateTime(endDay, timeOf("end") ?? midnight);
        resetDrafts();
        setPendingTimes(noPendingTimes);
        change({ start: startInstant, end: isEndBeforeStart({ start: startInstant, end: endInstant }) ? startInstant : endInstant });
    };

    const isTimeDisabledAt = (position: RangeEnd) => (time: TimeOfDay) => {
        const date = dateOf(position);
        return date != null && isEndBeforeStart({ ...instants, [position]: joinDateTime(date, time) });
    };

    const chooseTime = (position: RangeEnd, time: TimeOfDay) => {
        const date = dateOf(position);
        (position === "start" ? startTimeDraft : endTimeDraft).reset();
        if (date == null) {
            setPendingTime(position, time);
        } else {
            change({ ...instants, [position]: joinDateTime(date, time) });
        }
        setOpenTimeList(null);
    };

    const draftError = drafts.find((draft) => draft.error != null)?.error;
    const errorInput =
        startDateDraft.error != null
            ? inputRef
            : endDateDraft.error != null
              ? endInputRef
              : startTimeDraft.error != null
                ? startTimeInputRef
                : endTimeInputRef;

    const onKeyDown = (draft: typeof startDateDraft, openPopup: () => void) => (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            draft.commit();
        } else if (event.key === "Escape" && draft.hasDraft) {
            event.stopPropagation();
            draft.reset();
        } else if (event.key === "ArrowDown" && event.altKey && editable) {
            event.preventDefault();
            draft.commit();
            openPopup();
        }
    };

    return (
        <ControlFrame
            controlName="DateTimeRangePicker"
            {...ariaProps}
            id={id}
            disabled={disabledProp}
            readOnly={readOnlyProp}
            error={draftError}
            errorInput={errorInput}
            className={className}
            style={style}
        >
            {(control, { nameId }) => {
                const secondaryInputProps = {
                    type: "text",
                    autoComplete: "off",
                    disabled: control.disabled,
                    readOnly: control.readOnly,
                    "aria-describedby": control["aria-describedby"],
                    "aria-invalid": control["aria-invalid"],
                    "aria-required": control["aria-required"],
                };
                const timeInput = (position: RangeEnd) => {
                    const draft = position === "start" ? startTimeDraft : endTimeDraft;
                    const timeInputRef = position === "start" ? startTimeInputRef : endTimeInputRef;
                    const timeLabelledBy = clsx(nameId, position === "start" ? startLabelId : endLabelId, timeLabelId);
                    return (
                        <>
                            <span className={styles.timeSeparator} aria-hidden />
                            <input
                                {...secondaryInputProps}
                                ref={timeInputRef}
                                className={styles.timeInput}
                                value={draft.text}
                                placeholder={timePlaceholder}
                                aria-labelledby={timeLabelledBy}
                                onChange={draft.onChange}
                                onBlur={draft.commit}
                                onKeyDown={onKeyDown(draft, () => setOpenTimeList(position))}
                            />
                            <TimePopover
                                open={openTimeList === position}
                                onOpenChange={(nextOpen) => {
                                    commitDrafts();
                                    setOpenTimeList(nextOpen ? position : null);
                                }}
                                value={timeOf(position)}
                                onSelect={(time) => chooseTime(position, time)}
                                isTimeDisabled={isTimeDisabledAt(position)}
                                step={timeStep}
                                locale={locale}
                                triggerLabel={position === "start" ? labels.openStartTimeList : labels.openEndTimeList}
                                triggerClassName={styles.timeTrigger}
                                disabled={!editable}
                                finalFocus={timeInputRef}
                                labelledBy={timeLabelledBy}
                            />
                        </>
                    );
                };
                return (
                    <>
                        <span id={startLabelId} hidden>
                            {labels.start}
                        </span>
                        <span id={endLabelId} hidden>
                            {labels.end}
                        </span>
                        <span id={timeLabelId} hidden>
                            {labels.time}
                        </span>
                        <input
                            {...control}
                            ref={setInputRef}
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            className={styles.dateInput}
                            value={startDateDraft.text}
                            placeholder={placeholder}
                            aria-labelledby={clsx(nameId, startLabelId)}
                            onChange={startDateDraft.onChange}
                            onBlur={startDateDraft.commit}
                            onKeyDown={onKeyDown(startDateDraft, () => setOpen(true))}
                        />
                        {timeInput("start")}
                        <Icon name="arrow-right" className={styles.separator} />
                        <input
                            {...secondaryInputProps}
                            ref={endInputRef}
                            inputMode="numeric"
                            className={styles.dateInput}
                            value={endDateDraft.text}
                            placeholder={placeholder}
                            aria-labelledby={clsx(nameId, endLabelId)}
                            onChange={endDateDraft.onChange}
                            onBlur={endDateDraft.commit}
                            onKeyDown={onKeyDown(endDateDraft, () => setOpen(true))}
                        />
                        {timeInput("end")}
                        <input type="hidden" name={`${name}.start`} value={instants.start ?? ""} disabled={disabled} />
                        <input type="hidden" name={`${name}.end`} value={instants.end ?? ""} disabled={disabled} />
                        {clearable && editable && (instants.start != null || instants.end != null) && (
                            <button
                                type="button"
                                className={styles.clear}
                                aria-label={labels.clear}
                                onClick={() => {
                                    resetDrafts();
                                    setPendingTimes(noPendingTimes);
                                    onChange(null);
                                    inputRef.current?.focus();
                                }}
                            >
                                <Icon name="close" />
                            </button>
                        )}
                        <CalendarPopover
                            open={open}
                            onOpenChange={(nextOpen) => {
                                commitDrafts();
                                setPendingStart(null);
                                setOpen(nextOpen);
                            }}
                            triggerLabel={labels.openCalendar}
                            triggerClassName={styles.trigger}
                            disabled={!editable}
                            finalFocus={inputRef}
                            labelledBy={nameId}
                            start={pendingStart ?? start}
                            end={pendingStart == null ? end : null}
                            range
                            onSelect={(day) => {
                                if (startAwaitingEnd == null) {
                                    setPendingStart(day);
                                    return;
                                }
                                setPendingStart(null);
                                chooseDays(startAwaitingEnd, day);
                                setOpen(false);
                            }}
                            min={min}
                            max={max}
                            isDateDisabled={isCalendarDayDisabled}
                            locale={locale}
                            weekStartsOn={weekStartsOn ?? localeWeekStart(locale)}
                            months={months}
                            showToday={false}
                            labels={labels}
                        />
                    </>
                );
            }}
        </ControlFrame>
    );
});
