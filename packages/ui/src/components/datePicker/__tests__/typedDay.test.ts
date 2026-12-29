import { describe, expect, it } from "vitest";

import { defaultDateInputErrorLabels, defaultTimeInputErrorLabels, invalidTimeMessage, readTypedDay, readTypedTime } from "../typedDay";

const options = { locale: "de-AT", min: "2026-11-03", max: "2026-11-20", isDateDisabled: undefined, labels: defaultDateInputErrorLabels };

describe("readTypedDay", () => {
    it("reads a day within the limits", () => {
        expect(readTypedDay("6.11.2026", options)).toStrictEqual({ day: "2026-11-06" });
    });

    it("reads empty text as no day", () => {
        expect(readTypedDay("  ", options)).toStrictEqual({ day: null });
    });

    it("explains text that is no day with an example in the locale's format", () => {
        expect(readTypedDay("31.2.2026", options).error).toMatch(/^Enter a date like 24\.12\.\d{4}\.$/);
    });

    it("names the limits for a day outside them", () => {
        expect(readTypedDay("24.11.2026", options).error).toBe("Choose a date from 03.11.2026 to 20.11.2026.");
        expect(readTypedDay("1.1.2026", { ...options, max: undefined }).error).toBe("Choose 03.11.2026 or later.");
        expect(readTypedDay("1.1.2027", { ...options, min: undefined }).error).toBe("Choose 20.11.2026 or earlier.");
    });

    it("names a day that isDateDisabled disables", () => {
        const isWeekend = (date: string) => [0, 6].includes(new Date(date).getUTCDay());
        expect(readTypedDay("7.11.2026", { ...options, isDateDisabled: isWeekend }).error).toBe("07.11.2026 can't be chosen.");
        expect(readTypedDay("6.11.2026", { ...options, isDateDisabled: isWeekend })).toStrictEqual({ day: "2026-11-06" });
    });
});

describe("invalidTimeMessage", () => {
    it("shows an example time in the locale's clock", () => {
        expect(invalidTimeMessage("en-US", defaultDateInputErrorLabels)).toBe("Enter a time like 02:30 PM.");
        expect(invalidTimeMessage("de-AT", defaultDateInputErrorLabels)).toBe("Enter a time like 14:30.");
    });
});

describe("readTypedTime", () => {
    const timeOptions = { locale: "en-GB", min: "08:00", max: "18:00", isTimeDisabled: undefined, labels: defaultTimeInputErrorLabels };

    it("reads a time within the limits, and empty text as no time", () => {
        expect(readTypedTime("9:30", timeOptions)).toStrictEqual({ time: { hours: 9, minutes: 30 } });
        expect(readTypedTime(" ", timeOptions)).toStrictEqual({ time: null });
    });

    it("names the limits for a time outside them", () => {
        expect(readTypedTime("7:59", timeOptions).error).toBe("Choose a time from 08:00 to 18:00.");
        expect(readTypedTime("19:00", { ...timeOptions, min: undefined }).error).toBe("Choose 18:00 or earlier.");
    });

    it("names a time that isTimeDisabled disables, and explains text that is no time", () => {
        expect(readTypedTime("12:30", { ...timeOptions, isTimeDisabled: (time) => time === "12:30" }).error).toBe("12:30 can't be chosen.");
        expect(readTypedTime("noon", timeOptions).error).toBe("Enter a time like 14:30.");
    });
});
