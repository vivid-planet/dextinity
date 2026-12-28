import { describe, expect, it, vi } from "vitest";

import {
    addMonths,
    calendarYears,
    closestTimeIndex,
    formatDate,
    formatTime,
    isIsoDate,
    joinDateTime,
    localeWeekStart,
    monthsBetween,
    monthWeeks,
    nearestSelectableDay,
    parseDate,
    parseIsoTime,
    parseTime,
    splitDateTime,
    startOfWeek,
    timesOfDay,
    toIsoTime,
    validTimeLimit,
} from "../dateValues";

describe("isIsoDate", () => {
    it("accepts only valid calendar days as YYYY-MM-DD", () => {
        expect(isIsoDate("2026-11-06")).toBe(true);
        expect(isIsoDate("2024-02-29")).toBe(true);
        expect(isIsoDate("2026-02-29")).toBe(false);
        expect(isIsoDate("2026-11-6")).toBe(false);
        expect(isIsoDate("2026-11-06T00:00:00Z")).toBe(false);
        expect(isIsoDate(null)).toBe(false);
    });
});

describe("addMonths", () => {
    it("keeps the day or uses the last day of a shorter month", () => {
        expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
        expect(addMonths("2026-11-06", -11)).toBe("2025-12-06");
        expect(addMonths("2026-11-06", 12)).toBe("2027-11-06");
    });
});

describe("monthWeeks", () => {
    it("starts each week on the given day and fills six weeks with the adjacent months' days", () => {
        const weeks = monthWeeks("2026-11-15", 1);

        expect(weeks).toHaveLength(6);
        expect(weeks[0]).toStrictEqual(["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"]);
        expect(weeks[4]).toStrictEqual(["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29"]);
        expect(weeks[5][0]).toBe("2026-11-30");
        expect(weeks[5][6]).toBe("2026-12-06");
        expect(monthWeeks("2026-11-15", 0)[0][0]).toBe("2026-11-01");
    });
});

describe("startOfWeek", () => {
    it("goes back to the week's first day", () => {
        expect(startOfWeek("2026-11-06", 1)).toBe("2026-11-02");
        expect(startOfWeek("2026-11-06", 0)).toBe("2026-11-01");
        expect(startOfWeek("2026-11-02", 1)).toBe("2026-11-02");
    });
});

describe("localeWeekStart", () => {
    it("follows the locale's first day of the week", () => {
        expect(localeWeekStart("de-AT")).toBe(1);
        expect(localeWeekStart("en-US")).toBe(0);
    });
});

describe("formatDate", () => {
    it("formats the day in the locale without shifting it by the time zone", () => {
        expect(formatDate("2026-11-06", "de-AT")).toBe("06.11.2026");
        expect(formatDate("2026-11-06", "en-US")).toBe("11/06/2026");
        expect(formatDate("not a date", "en-US")).toBe("");
    });

    it.each(["th-TH", "ar-EG", "fa-IR"])("shows a day in %s that parseDate reads back", (locale) => {
        expect(parseDate(formatDate("2026-11-06", locale), locale)).toBe("2026-11-06");
    });
});

describe("parseDate", () => {
    it("reads the locale's order of day, month, and year", () => {
        expect(parseDate("6.11.2026", "de-AT")).toBe("2026-11-06");
        expect(parseDate("11/6/2026", "en-US")).toBe("2026-11-06");
        expect(parseDate("6/11/2026", "en-GB")).toBe("2026-11-06");
    });

    it("reads digits without separators, two-digit years, and a missing year", () => {
        expect(parseDate("06112026", "de-AT")).toBe("2026-11-06");
        expect(parseDate("061126", "de-AT", 2026)).toBe("2026-11-06");
        expect(parseDate("1.1.99", "de-AT", 2026)).toBe("1999-01-01");
        expect(parseDate("6.11", "de-AT", 2026)).toBe("2026-11-06");
    });

    it("always reads YYYY-MM-DD", () => {
        expect(parseDate("2026-11-06", "en-US")).toBe("2026-11-06");
    });

    it("rejects text that is not a valid day", () => {
        expect(parseDate("", "de-AT")).toBeNull();
        expect(parseDate("31.2.2026", "de-AT")).toBeNull();
        expect(parseDate("tomorrow", "de-AT")).toBeNull();
        expect(parseDate("1.2.3.4", "de-AT")).toBeNull();
        expect(parseDate("123.1.2026", "de-AT")).toBeNull();
    });
});

describe("parseTime", () => {
    it("reads 24-hour and 12-hour times with or without separators", () => {
        expect(parseTime("9:30")).toStrictEqual({ hours: 9, minutes: 30 });
        expect(parseTime("09.30")).toStrictEqual({ hours: 9, minutes: 30 });
        expect(parseTime("0930")).toStrictEqual({ hours: 9, minutes: 30 });
        expect(parseTime("930")).toStrictEqual({ hours: 9, minutes: 30 });
        expect(parseTime("17")).toStrictEqual({ hours: 17, minutes: 0 });
        expect(parseTime("9:30 PM")).toStrictEqual({ hours: 21, minutes: 30 });
        expect(parseTime("12 am")).toStrictEqual({ hours: 0, minutes: 0 });
    });

    it("rejects times that don't exist", () => {
        expect(parseTime("24:00")).toBeNull();
        expect(parseTime("9:60")).toBeNull();
        expect(parseTime("13 pm")).toBeNull();
        expect(parseTime("noon")).toBeNull();
    });
});

describe("parseIsoTime", () => {
    it("reads HH:mm on the 24-hour clock, also without leading zeros", () => {
        expect(parseIsoTime("08:30")).toStrictEqual({ hours: 8, minutes: 30 });
        expect(parseIsoTime("23:59")).toStrictEqual({ hours: 23, minutes: 59 });
        expect(parseIsoTime("8:30")).toStrictEqual({ hours: 8, minutes: 30 });
        expect(parseIsoTime("8:5")).toStrictEqual({ hours: 8, minutes: 5 });
        expect(parseIsoTime("24:00")).toBeNull();
        expect(parseIsoTime("08:30:00")).toBeNull();
        expect(parseIsoTime(null)).toBeNull();
    });
});

describe("validTimeLimit", () => {
    it("adds leading zeros and drops a limit that is no time", () => {
        expect(validTimeLimit("8:00")).toBe("08:00");
        expect(validTimeLimit("noon")).toBeUndefined();
    });
});

describe("formatTime", () => {
    it("uses the locale's clock", () => {
        expect(formatTime({ hours: 21, minutes: 5 }, "de-AT")).toBe("21:05");
        expect(formatTime({ hours: 21, minutes: 5 }, "en-US")).toBe("09:05 PM");
    });

    it.each(["ko", "zh-TW", "ar-EG", "ms", "sq", "so"])("shows a time in %s that parseTime reads back", (locale) => {
        expect(parseTime(formatTime({ hours: 21, minutes: 5 }, locale))).toStrictEqual({ hours: 21, minutes: 5 });
    });

    it.each(["en-US-u-hc-h24", "en-US-u-hc-h11"])("shows midnight and noon in %s so that parseTime reads them back", (locale) => {
        expect(parseTime(formatTime({ hours: 0, minutes: 0 }, locale))).toStrictEqual({ hours: 0, minutes: 0 });
        expect(parseTime(formatTime({ hours: 12, minutes: 0 }, locale))).toStrictEqual({ hours: 12, minutes: 0 });
    });
});

describe("toIsoTime", () => {
    it("writes the time as HH:mm on the 24-hour clock, so times compare as text", () => {
        expect(toIsoTime({ hours: 7, minutes: 5 })).toBe("07:05");
        expect(toIsoTime({ hours: 18, minutes: 30 })).toBe("18:30");
    });
});

describe("joinDateTime and splitDateTime", () => {
    it("round-trip a local day and time through an ISO date-time", () => {
        const value = joinDateTime("2026-11-06", { hours: 8, minutes: 30 });

        expect(value).toBe(new Date(2026, 10, 6, 8, 30).toISOString());
        expect(splitDateTime(value)).toStrictEqual({ date: "2026-11-06", time: { hours: 8, minutes: 30 } });
    });

    it("keeps a time that only the daylight saving change of another year skips", () => {
        vi.stubEnv("TZ", "Europe/Berlin");
        const value = joinDateTime("2026-03-26", { hours: 2, minutes: 30 });
        vi.unstubAllEnvs();

        expect(value).toBe("2026-03-26T01:30:00.000Z");
    });

    it("reads nothing from an empty or invalid value", () => {
        expect(splitDateTime(null)).toBeNull();
        expect(splitDateTime("")).toBeNull();
        expect(splitDateTime("soon")).toBeNull();
    });
});

describe("monthsBetween", () => {
    it("counts whole months across years in both directions", () => {
        expect(monthsBetween("2026-11-30", "2027-01-01")).toBe(2);
        expect(monthsBetween("2026-11-06", "1990-05-17")).toBe(-438);
    });
});

describe("calendarYears", () => {
    it("offers the years from min to max", () => {
        expect(calendarYears("2026-11-01", "2025-03-04", "2027-01-01", "2026-11-12")).toEqual([2025, 2026, 2027]);
    });

    it("offers the given number of years around today where a limit is missing, always including the shown year", () => {
        expect(calendarYears("2026-11-01", undefined, "2027-12-31", "2026-11-12", 2)).toEqual([2024, 2025, 2026, 2027]);
        const years = calendarYears("1900-01-01", undefined, undefined, "2026-11-12", 1);
        expect(years[0]).toBe(1900);
        expect(years.at(-1)).toBe(2027);
    });
});

describe("timesOfDay", () => {
    it("lists the day's times from midnight in the given step", () => {
        const times = timesOfDay(15);

        expect(times).toHaveLength(96);
        expect(times[0]).toEqual({ hours: 0, minutes: 0 });
        expect(times[1]).toEqual({ hours: 0, minutes: 15 });
        expect(times[95]).toEqual({ hours: 23, minutes: 45 });
        expect(timesOfDay(90).at(-1)).toEqual({ hours: 22, minutes: 30 });
    });

    it("lists the times from the first time until midnight", () => {
        const times = timesOfDay(15, { hours: 23, minutes: 10 });

        expect(times).toEqual([
            { hours: 23, minutes: 10 },
            { hours: 23, minutes: 25 },
            { hours: 23, minutes: 40 },
            { hours: 23, minutes: 55 },
        ]);
    });

    it("falls back to 15 minutes for a step that isn't at least one minute", () => {
        expect(timesOfDay(Number.NaN)).toHaveLength(96);
        expect(timesOfDay(0)).toHaveLength(96);
        expect(timesOfDay(-30)).toHaveLength(96);
        expect(timesOfDay(Number.POSITIVE_INFINITY)).toHaveLength(96);
    });
});

describe("closestTimeIndex", () => {
    it("finds the closest time, the earlier one on a tie", () => {
        const times = timesOfDay(30);

        expect(closestTimeIndex(times, { hours: 8, minutes: 30 })).toBe(17);
        expect(closestTimeIndex(times, { hours: 8, minutes: 40 })).toBe(17);
        expect(closestTimeIndex(times, { hours: 8, minutes: 45 })).toBe(17);
        expect(closestTimeIndex(times, { hours: 23, minutes: 59 })).toBe(47);
    });
});

describe("nearestSelectableDay", () => {
    const isWeekday = (date: string) => ![0, 6].includes(new Date(date).getUTCDay());

    it("finds the closest selectable day between the bounds", () => {
        expect(nearestSelectableDay("2026-11-21", "2026-11-01", "2026-11-30", isWeekday)).toBe("2026-11-20");
        expect(nearestSelectableDay("2026-11-21", "2026-11-21", "2026-11-30", isWeekday)).toBe("2026-11-23");
        expect(nearestSelectableDay("2026-11-21", "2026-11-21", "2026-11-22", isWeekday)).toBeUndefined();
    });
});
