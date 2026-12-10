import "@fontsource-variable/roboto-flex/full.css";

import { LicenseInfo } from "@mui/x-license";
import type { Preview } from "@storybook/react-vite";
import type { GlobalTypes } from "storybook/internal/csf";

import { DextinityConfigProviderDecorator } from "./decorators/DextinityConfigProvider.decorator";
import { IntlDecorator, LocaleOption } from "./decorators/IntlProvider.decorator";
import { LayoutDecorator, LayoutOption } from "./decorators/Layout.decorator";
import { ThemeOption, ThemeProviderDecorator } from "./decorators/ThemeProvider.decorator";
import { worker } from "./mocks/browser";

if (import.meta.env.MUI_LICENSE_KEY) {
    LicenseInfo.setLicenseKey(import.meta.env.MUI_LICENSE_KEY);
}

export const globalTypes: GlobalTypes = {
    theme: {
        description: "Global MUI Theme",
        toolbar: {
            title: "Theme",
            icon: "paintbrush",
            items: [
                { value: ThemeOption.Dextinity, right: "🟩", title: "Dextinity Theme" },
                { value: ThemeOption.Mui, right: "🟦", title: "Mui Theme" },
            ],
            dynamicTitle: true,
        },
    },
    locale: {
        name: "Locale",
        description: "Locale",
        toolbar: {
            title: "Locale",
            icon: "globe",
            items: [
                { value: LocaleOption.English, title: "English", right: "🇺🇸" },
                { value: LocaleOption.German, title: "German", right: "🇩🇪" },
            ],
            dynamicTitle: true,
        },
    },
    layout: {
        description: "Layout",
        toolbar: {
            title: "Layout",
            icon: "switchalt",
            items: [
                { value: LayoutOption.Padded, title: "Padded" },
                { value: LayoutOption.Default, title: "Default" },
            ],
            dynamicTitle: true,
        },
    },
};

const workerStarted = worker.start({ onUnhandledFrame: "bypass", quiet: "__vitest_browser__" in globalThis });

const preview: Preview = {
    tags: ["autodocs"],
    decorators: [ThemeProviderDecorator, IntlDecorator, LayoutDecorator, DextinityConfigProviderDecorator],
    loaders: [
        async () => {
            await workerStarted;
            return {};
        },
    ],
    parameters: {
        docs: {
            codePanel: true,
        },
    },
};

export default preview;
