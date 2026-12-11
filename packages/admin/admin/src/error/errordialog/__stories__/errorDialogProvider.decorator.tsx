import type { Decorator } from "@storybook/react-vite";

import { ErrorDialogHandler } from "../ErrorDialogHandler";

export function errorDialogStoryProviderDecorator(): Decorator {
    return (Story) => {
        return (
            <>
                <ErrorDialogHandler />
                <Story />
            </>
        );
    };
}
