import { format, isValid, parse } from "date-fns";

const isoDateFormat = "yyyy-MM-dd";

/**
 * Whether the value is a date in the format YYYY-MM-DD that exists, e.g. not "2026-13-45" or "2026-02-30". Formatted
 * again because `parse` also takes "2026-1-5", which the date picker's `new Date` parses in some browsers only.
 */
export function isIsoDate(value: string) {
    const date = parse(value, isoDateFormat, new Date());
    return isValid(date) && format(date, isoDateFormat) === value;
}

/**
 * The date of a form value in the format YYYY-MM-DD, in the user's time zone, as the date picker shows it, e.g.
 * "2026-07-11" for "2026-07-10T22:55:55.649Z" in Vienna. A date without a time is kept, because the picker saves it as
 * it is. Anything else, e.g. an empty value, is returned unchanged.
 */
export function toLocalIsoDate(value: unknown): unknown {
    if (typeof value === "string" && isIsoDate(value)) {
        return value;
    }
    const date = value instanceof Date ? value : typeof value === "string" && value !== "" ? new Date(value) : undefined;
    if (!date || !isValid(date)) {
        return value;
    }
    return format(date, isoDateFormat);
}
