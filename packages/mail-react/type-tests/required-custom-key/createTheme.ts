import { createTheme } from "@dextinity/mail-react";

declare module "@dextinity/mail-react" {
    interface Theme {
        card: { borderRadius: string };
    }
}

export const borderRadius: string = createTheme({ card: { borderRadius: "8px" } }).card.borderRadius;

// @ts-expect-error A required custom key has no default.
createTheme();
