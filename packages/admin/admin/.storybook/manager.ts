import { addons } from "storybook/manager-api";
import { defaultConfig, type TagBadgeParameters } from "storybook-addon-tag-badges/manager-helpers";

import theme from "./theme";

addons.setConfig({
    theme,
    tagBadges: [
        {
            tags: "development",
            badge: {
                text: "Dev",
                style: "blue",
                tooltip: "Development story: not part of the consumer docs, hidden from the sidebar by default",
            },
        },
        // Badges match in order, so the default config comes after the custom badges to let them take precedence
        ...defaultConfig,
    ] satisfies TagBadgeParameters,
});
