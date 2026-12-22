import type { Decorator } from "@storybook/react-vite";
import { IntlProvider } from "react-intl";

/** Provides the intl from which the components take their built-in texts, as the application does. */
export const intlDecorator: Decorator = (Story) => (
    <IntlProvider locale="en">
        <Story />
    </IntlProvider>
);
