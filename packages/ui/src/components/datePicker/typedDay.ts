import {
    formatDate,
    formatTime,
    type IsoDate,
    isTimeWithin,
    isWithin,
    parseDate,
    parseIsoTime,
    parseTime,
    type TimeOfDay,
    toIsoTime,
} from "./dateValues";

/**
 * The texts that say why typed text can't be used as a day or time. Part of the date pickers' labels.
 */
export interface DateInputErrorLabels {
    /** Shown for typed text that isn't a day, with an example day in the expected format. */
    invalidDate: (example: string) => string;
    /** Shown for a typed day before `min` or after `max`, with the formatted limits that are set. */
    dateOutOfRange: (min: string | undefined, max: string | undefined) => string;
    /** Shown for a typed day that `isDateDisabled` disables, with the formatted day. */
    dateDisabled: (date: string) => string;
    /** Shown for typed text that isn't a time of day, with an example time in the expected format. */
    invalidTime: (example: string) => string;
    /** Shown for a time that `isTimeDisabled` disables on the chosen day, with the formatted time. */
    timeDisabled: (time: string) => string;
}

export const defaultDateInputErrorLabels: DateInputErrorLabels = {
    invalidDate: (example) => `Enter a date like ${example}.`,
    dateOutOfRange: (min, max) =>
        min != null && max != null ? `Choose a date from ${min} to ${max}.` : min != null ? `Choose ${min} or later.` : `Choose ${max} or earlier.`,
    dateDisabled: (date) => `${date} can't be chosen.`,
    invalidTime: (example) => `Enter a time like ${example}.`,
    timeDisabled: (time) => `${time} can't be chosen.`,
};

/**
 * The result of reading typed text: the day, `null` for empty text, or why it can't be used.
 */
export type TypedDay = { day: IsoDate | null; error?: undefined } | { day?: undefined; error: string };

/**
 * Reads a day typed in the locale's format and checks it against `min`, `max`, and `isDateDisabled`.
 */
export function readTypedDay(
    text: string,
    {
        locale,
        min,
        max,
        isDateDisabled,
        labels,
    }: {
        locale: string | undefined;
        min: IsoDate | undefined;
        max: IsoDate | undefined;
        isDateDisabled: ((date: IsoDate) => boolean) | undefined;
        labels: DateInputErrorLabels;
    },
): TypedDay {
    if (text.trim() === "") {
        return { day: null };
    }
    const day = parseDate(text, locale);
    if (day == null) {
        return { error: labels.invalidDate(formatDate(`${new Date().getFullYear()}-12-24`, locale)) };
    }
    if (!isWithin(day, min, max)) {
        return {
            error: labels.dateOutOfRange(min != null ? formatDate(min, locale) : undefined, max != null ? formatDate(max, locale) : undefined),
        };
    }
    if (isDateDisabled?.(day) === true) {
        return { error: labels.dateDisabled(formatDate(day, locale)) };
    }
    return { day };
}

/**
 * The message for typed text that isn't a time of day.
 */
export function invalidTimeMessage(locale: string | undefined, labels: Pick<DateInputErrorLabels, "invalidTime">) {
    return labels.invalidTime(formatTime({ hours: 14, minutes: 30 }, locale));
}

/**
 * The texts that say why typed text can't be used as a time of day. Part of the time pickers' labels.
 */
export interface TimeInputErrorLabels extends Pick<DateInputErrorLabels, "invalidTime" | "timeDisabled"> {
    /** Shown for a typed time before `min` or after `max`, with the formatted limits that are set. */
    timeOutOfRange: (min: string | undefined, max: string | undefined) => string;
}

export const defaultTimeInputErrorLabels: TimeInputErrorLabels = {
    invalidTime: defaultDateInputErrorLabels.invalidTime,
    timeDisabled: defaultDateInputErrorLabels.timeDisabled,
    timeOutOfRange: (min, max) =>
        min != null && max != null ? `Choose a time from ${min} to ${max}.` : min != null ? `Choose ${min} or later.` : `Choose ${max} or earlier.`,
};

/**
 * The result of reading typed text: the time of day, `null` for empty text, or why it can't be used.
 */
export type TypedTime = { time: TimeOfDay | null; error?: undefined } | { time?: undefined; error: string };

/**
 * Reads a typed time of day and checks it against `min`, `max`, and `isTimeDisabled`, all as `HH:mm`.
 */
export function readTypedTime(
    text: string,
    {
        locale,
        min,
        max,
        isTimeDisabled,
        labels,
    }: {
        locale: string | undefined;
        min: string | undefined;
        max: string | undefined;
        isTimeDisabled: ((time: string) => boolean) | undefined;
        labels: TimeInputErrorLabels;
    },
): TypedTime {
    if (text.trim() === "") {
        return { time: null };
    }
    const time = parseTime(text);
    if (time == null) {
        return { error: invalidTimeMessage(locale, labels) };
    }
    if (!isTimeWithin(time, min, max)) {
        const formatLimit = (limit: string | undefined) => {
            const limitTime = parseIsoTime(limit);
            return limitTime == null ? undefined : formatTime(limitTime, locale);
        };
        return { error: labels.timeOutOfRange(formatLimit(min), formatLimit(max)) };
    }
    if (isTimeDisabled?.(toIsoTime(time)) === true) {
        return { error: labels.timeDisabled(formatTime(time, locale)) };
    }
    return { time };
}
