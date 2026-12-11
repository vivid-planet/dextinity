import { describe, expect, it } from "vitest";

import { hexToHsv, hsvToHex, normalizeHexColor } from "../colorValues";

describe("normalizeHexColor", () => {
    it.each([
        ["#1a2b3c", "#1a2b3c"],
        ["#1A2B3C", "#1a2b3c"],
        ["1a2b3c", "#1a2b3c"],
        ["  #1a2b3c ", "#1a2b3c"],
        ["#abc", "#aabbcc"],
        ["ABC", "#aabbcc"],
    ])("reads %j as %j", (text, expected) => {
        expect(normalizeHexColor(text)).toBe(expected);
    });

    it.each(["", "#", "#12", "#1234", "#12345", "#1234567", "#ggg", "red", "rgb(0, 0, 0)", "##abc"])("rejects %j", (text) => {
        expect(normalizeHexColor(text)).toBeNull();
    });
});

describe("hexToHsv", () => {
    it.each([
        ["#ff0000", { hue: 0, saturation: 100, brightness: 100 }],
        ["#00ff00", { hue: 120, saturation: 100, brightness: 100 }],
        ["#0000ff", { hue: 240, saturation: 100, brightness: 100 }],
        ["#ff00ff", { hue: 300, saturation: 100, brightness: 100 }],
        ["#ffffff", { hue: 0, saturation: 0, brightness: 100 }],
        ["#000000", { hue: 0, saturation: 0, brightness: 0 }],
        ["#808080", { hue: 0, saturation: 0, brightness: (128 / 255) * 100 }],
    ])("converts %s", (hex, expected) => {
        const hsv = hexToHsv(hex);
        expect(hsv.hue).toBeCloseTo(expected.hue);
        expect(hsv.saturation).toBeCloseTo(expected.saturation);
        expect(hsv.brightness).toBeCloseTo(expected.brightness);
    });

    it("reads the short form", () => {
        expect(hexToHsv("#f00")).toEqual({ hue: 0, saturation: 100, brightness: 100 });
    });
});

describe("hsvToHex", () => {
    it.each([
        [{ hue: 0, saturation: 100, brightness: 100 }, "#ff0000"],
        [{ hue: 60, saturation: 100, brightness: 100 }, "#ffff00"],
        [{ hue: 180, saturation: 50, brightness: 50 }, "#408080"],
        [{ hue: 360, saturation: 100, brightness: 100 }, "#ff0000"],
        [{ hue: 210, saturation: 0, brightness: 100 }, "#ffffff"],
        [{ hue: 210, saturation: 100, brightness: 0 }, "#000000"],
        [{ hue: -120, saturation: 150, brightness: 120 }, "#0000ff"],
    ])("converts %j to %s", (hsv, expected) => {
        expect(hsvToHex(hsv)).toBe(expected);
    });

    it.each(["#1a2b3c", "#ff8800", "#0d9488", "#7c3aed", "#fefefe", "#010101"])("round-trips %s", (hex) => {
        expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    });
});
