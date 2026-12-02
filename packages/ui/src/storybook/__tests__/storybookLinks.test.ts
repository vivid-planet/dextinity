import { describe, expect, it } from "vitest";

import { storybookPathOfLink } from "../storybookLinks";

describe("storybookPathOfLink", () => {
    it("keeps the id in the standalone Storybook", () => {
        expect(storybookPathOfLink("?path=/docs/patterns-forms--docs", null)).toBe("?path=/docs/patterns-forms--docs");
        expect(storybookPathOfLink("/?path=/story/shell-app-frame-appshell--with-assistant", null)).toBe(
            "?path=/story/shell-app-frame-appshell--with-assistant",
        );
    });

    it("prefixes the id with the ref in the combined Storybook", () => {
        expect(storybookPathOfLink("?path=/docs/patterns-forms--docs#rules", "@dextinity/ui")).toBe(
            "?path=/docs/@dextinity/ui_patterns-forms--docs#rules",
        );
        expect(storybookPathOfLink("/?path=/story/shell-app-frame-appshell--with-assistant", "@dextinity/ui")).toBe(
            "?path=/story/@dextinity/ui_shell-app-frame-appshell--with-assistant",
        );
    });

    it("doesn't prefix an id that has the prefix already", () => {
        expect(storybookPathOfLink("?path=/docs/@dextinity/ui_patterns-forms--docs", "@dextinity/ui")).toBe(
            "?path=/docs/@dextinity/ui_patterns-forms--docs",
        );
    });

    it("ignores other links", () => {
        expect(storybookPathOfLink("#rules", "@dextinity/ui")).toBeNull();
        expect(storybookPathOfLink("https://example.com/?path=/docs/x--docs", "@dextinity/ui")).toBeNull();
        expect(storybookPathOfLink("?path=/settings/about", "@dextinity/ui")).toBeNull();
    });
});
