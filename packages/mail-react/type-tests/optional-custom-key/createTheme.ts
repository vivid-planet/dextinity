import { createTheme } from "@dextinity/mail-react";

declare module "@dextinity/mail-react" {
    interface Theme {
        card?: { borderRadius: string };
    }
}

export const theme = createTheme();
