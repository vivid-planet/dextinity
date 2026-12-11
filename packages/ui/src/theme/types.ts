export type ThemeColorScheme = "dark" | "high-contrast" | "light";
export type ThemeBrand = "dextinity" | "ai-hub";
export type ThemeDensity = "comfortable" | "standard" | "compact";
/**
 * A step of the layout spacing scale, from tight to loose: `related` between the parts of one thing, `items` between sibling items
 * in a row, `group` between the pieces of content in a group, `fields` between form fields, `block` between cards and panels,
 * `section` between the sections of a page. Each step follows the density.
 */
export type LayoutSpace = "none" | "related" | "items" | "group" | "fields" | "block" | "section";
