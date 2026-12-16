/**
 * A color in the HSV model: `hue` in degrees from 0 to 360, `saturation` and `brightness` in percent from 0 to 100.
 */
export interface HsvColor {
    hue: number;
    saturation: number;
    brightness: number;
}

const shortHexPattern = /^[0-9a-f]{3}$/i;
const longHexPattern = /^[0-9a-f]{6}$/i;

/**
 * Reads a typed hex color, with or without `#`, in three or six digits and any case, e.g. `#1A2B3C`, `1a2b3c`, or `#abc`, and returns it
 * as `#rrggbb` in lowercase, or `null` when the text is no hex color.
 */
export function normalizeHexColor(text: string): string | null {
    const trimmed = text.trim();
    const digits = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed;
    if (shortHexPattern.test(digits)) {
        return `#${Array.from(digits, (digit) => digit + digit)
            .join("")
            .toLowerCase()}`;
    }
    if (longHexPattern.test(digits)) {
        return `#${digits.toLowerCase()}`;
    }
    return null;
}

function clamp(value: number, min: number, max: number) {
    return Math.min(max, Math.max(min, value));
}

/**
 * Converts a hex color, `#rrggbb` or any form `normalizeHexColor` reads, to HSV. A gray has the hue 0, and black the saturation 0.
 */
export function hexToHsv(hex: string): HsvColor {
    const normalized = normalizeHexColor(hex);
    if (normalized == null) {
        throw new Error(`hexToHsv: "${hex}" is no hex color.`);
    }
    const [red, green, blue] = [1, 3, 5].map((start) => parseInt(normalized.slice(start, start + 2), 16) / 255);
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const chroma = max - min;

    let hue = 0;
    if (chroma > 0) {
        if (max === red) {
            hue = ((green - blue) / chroma) % 6;
        } else if (max === green) {
            hue = (blue - red) / chroma + 2;
        } else {
            hue = (red - green) / chroma + 4;
        }
        hue = (hue * 60 + 360) % 360;
    }

    return { hue, saturation: max === 0 ? 0 : (chroma / max) * 100, brightness: max * 100 };
}

/**
 * Converts an HSV color to `#rrggbb` in lowercase. Values out of range are clamped, and a hue of 360 is the same as 0.
 */
export function hsvToHex({ hue, saturation, brightness }: HsvColor): string {
    const hueSector = (((hue % 360) + 360) % 360) / 60;
    const saturationFraction = clamp(saturation, 0, 100) / 100;
    const brightnessFraction = clamp(brightness, 0, 100) / 100;
    const channel = (offset: number) => {
        const position = (offset + hueSector) % 6;
        return brightnessFraction - brightnessFraction * saturationFraction * Math.max(0, Math.min(position, 4 - position, 1));
    };
    return `#${[channel(5), channel(3), channel(1)]
        .map((value) =>
            Math.round(value * 255)
                .toString(16)
                .padStart(2, "0"),
        )
        .join("")}`;
}
