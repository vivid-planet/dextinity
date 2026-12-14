import { MockedProvider } from "@apollo/client/testing/react";
import type { Decorator } from "@storybook/react-vite";

import { RouterMemoryRouter } from "../../router/MemoryRouter";

export function editDialogDecorator(): Decorator {
    return (Story) => {
        return (
            <MockedProvider>
                <RouterMemoryRouter>
                    <Story />
                </RouterMemoryRouter>
            </MockedProvider>
        );
    };
}
