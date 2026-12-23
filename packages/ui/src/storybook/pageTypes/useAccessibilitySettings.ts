import { useEffect } from "react";

import { accessibilitySettings } from "./userSettings";

const classNames: Record<keyof typeof accessibilitySettings, string> = {
    reduceMotion: "prototype-reduce-motion",
    underlineLinks: "prototype-underline-links",
    largerText: "prototype-larger-text",
    alwaysShowFocus: "prototype-always-show-focus",
};

/** Puts the accessibility settings on the document, so they also reach menus and dialogs, which render outside the page. */
export function useAccessibilitySettings() {
    const reduceMotion = accessibilitySettings.reduceMotion.useValue();
    const underlineLinks = accessibilitySettings.underlineLinks.useValue();
    const largerText = accessibilitySettings.largerText.useValue();
    const alwaysShowFocus = accessibilitySettings.alwaysShowFocus.useValue();

    useEffect(() => {
        const values = { reduceMotion, underlineLinks, largerText, alwaysShowFocus };
        const root = document.documentElement;
        for (const [key, className] of Object.entries(classNames) as [keyof typeof classNames, string][]) {
            root.classList.toggle(className, values[key] === "on");
        }
        return () => {
            for (const className of Object.values(classNames)) {
                root.classList.remove(className);
            }
        };
    }, [reduceMotion, underlineLinks, largerText, alwaysShowFocus]);
}
