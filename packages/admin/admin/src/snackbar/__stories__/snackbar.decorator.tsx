import type { Decorator } from "@storybook/react-vite";

import { SnackbarProvider } from "../SnackbarProvider";

export function snackbarDecorator(): Decorator {
    return (Story) => {
        return (
            <SnackbarProvider>
                <Story />
            </SnackbarProvider>
        );
    };
}
