import { createBreakpoint } from "./createBreakpoint.js";
import { defaultTheme } from "./defaultTheme.js";
import type {
    Theme,
    ThemeBackgroundColors,
    ThemeBreakpoints,
    ThemeButton,
    ThemeColors,
    ThemeDivider,
    ThemeList,
    ThemeSizes,
    ThemeText,
} from "./themeTypes.js";

type DefaultThemeKey = "sizes" | "breakpoints" | "text" | "list" | "divider" | "button" | "colors";

type CustomThemeValues = Omit<Theme, DefaultThemeKey>;

type CreateThemeOverrides = CustomThemeValues & {
    sizes?: Partial<ThemeSizes>;
    breakpoints?: Partial<ThemeBreakpoints>;
    text?: Partial<ThemeText>;
    list?: Partial<ThemeList>;
    divider?: Partial<ThemeDivider>;
    button?: Partial<ThemeButton>;
    colors?: { background?: Partial<ThemeBackgroundColors> } & Partial<Omit<ThemeColors, "background">>;
};

type CreateThemeArgs = keyof CustomThemeValues extends never ? [overrides?: CreateThemeOverrides] : [overrides: CreateThemeOverrides];

/**
 * Creates a complete theme by merging optional overrides onto the default
 * theme values.
 *
 * Breakpoint overrides must be `ThemeBreakpoint` objects constructed via
 * `createBreakpoint`. Arbitrary breakpoint keys from `ThemeBreakpoints`
 * module augmentation are supported and flow through to the result.
 *
 * `breakpoints.default` is always auto-derived from `sizes.bodyWidth` unless
 * explicitly overridden.
 *
 * Top-level keys added to `Theme` via module augmentation have no default, so
 * they are required and flow through to the result unchanged.
 */
export function createTheme(...[overrides = {}]: CreateThemeArgs): Theme {
    const { sizes, breakpoints, text, list, divider, button, colors, ...customValues } = overrides;
    const resolvedSizes: ThemeSizes = { ...defaultTheme.sizes, ...sizes };

    return {
        ...customValues,
        sizes: resolvedSizes,
        breakpoints: {
            ...defaultTheme.breakpoints,
            default: createBreakpoint(resolvedSizes.bodyWidth),
            ...breakpoints,
        },
        text: { ...defaultTheme.text, ...text },
        list: { ...defaultTheme.list, ...list },
        divider: { ...defaultTheme.divider, ...divider },
        button: { ...defaultTheme.button, ...button },
        colors: {
            ...defaultTheme.colors,
            ...colors,
            background: { ...defaultTheme.colors.background, ...colors?.background },
        },
    };
}
