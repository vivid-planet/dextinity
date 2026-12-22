import "@fontsource-variable/inter";
import "@fontsource/source-sans-pro/400.css";
import "@fontsource/source-sans-pro/600.css";
import "@fontsource/source-sans-pro/700.css";
import "../icons.css";

import type { Preview } from "@storybook/react-vite";

import { CanvasWithStyleSource } from "../src/storybook/CanvasWithStyleSource";
import { argsUpdatesInTestsDecorator } from "../src/storybook/argsUpdatesInTests";
import { colorSchemeBackgroundDecorator } from "../src/storybook/colorSchemeBackgroundDecorator";
import { DocsPage } from "../src/storybook/docs/DocsPage";
import { closedOnDocsPageDecorator, openAgainAfterDocsPage, popupRoomDecorator } from "../src/storybook/docsPopups";
import { checkDocsPopups, docsFrameDecorator } from "../src/storybook/docsPopupsCheck";
import { intlDecorator } from "../src/storybook/intlDecorator";
import { keyboardPlatformDecorator } from "../src/storybook/keyboardPlatformDecorator";
import { renderSourceWithArgs } from "../src/storybook/renderSourceWithArgs";
import { restoreMocksOnFirstRender } from "../src/storybook/restoreMocksOnFirstRender";
import { followStorybookLinksInRef } from "../src/storybook/storybookLinks";

followStorybookLinksInRef();

const preview: Preview = {
    tags: ["autodocs"],
    // `ref` reaches the props table only for some components, and without a description
    argTypes: { ref: { table: { disable: true } } },
    beforeEach: [restoreMocksOnFirstRender, openAgainAfterDocsPage],
    decorators: [
        colorSchemeBackgroundDecorator,
        keyboardPlatformDecorator,
        popupRoomDecorator,
        closedOnDocsPageDecorator,
        docsFrameDecorator,
        argsUpdatesInTestsDecorator,
        intlDecorator,
    ],
    afterEach: checkDocsPopups,
    parameters: {
        test: { restoreMocks: false },
        docs: {
            codePanel: true,
            page: DocsPage,
            components: { Canvas: CanvasWithStyleSource },
            source: { type: "dynamic", transform: renderSourceWithArgs },
        },
    },
};

export default preview;
