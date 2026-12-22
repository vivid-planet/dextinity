// A named import of `cache` fails to load with React 18, which has no `cache`
// eslint-disable-next-line no-restricted-imports
import * as React from "react";
import { createIntl, createIntlCache, type IntlConfig, type IntlShape } from "react-intl/server";

type ServerIntlRef = { current: IntlShape | null };

const intlCache = createIntlCache();

let getServerIntlRefForRequest: (() => ServerIntlRef) | undefined;

// `cache` keeps one ref per server request, so the language of one visitor never reaches another
function getServerIntlRef(): ServerIntlRef {
    getServerIntlRefForRequest ??= React.cache((): ServerIntlRef => ({ current: null }));
    return getServerIntlRefForRequest();
}

/**
 * Sets the language and messages of the components that render in Server Components, for the current request.
 * Server Components can't read the context of `IntlProvider`, so call it in the layout and in every page that renders such components:
 * Next.js renders layouts and pages concurrently, and doesn't render the layout again on client-side navigation.
 */
export function setUiServerIntl(locale: string, messages: IntlConfig["messages"]): void {
    getServerIntlRef().current = createIntl({ locale, defaultLocale: locale, messages }, intlCache);
}

/** The version of `useIntl` for Server Components, which `#intl` resolves to there. */
export function useIntl(): IntlShape {
    const intl = getServerIntlRef().current;
    if (!intl) {
        throw new Error(
            "The intl of @dextinity/ui isn't set. Call setUiServerIntl() from @dextinity/ui/server in the layout and page before rendering its components in Server Components.",
        );
    }
    return intl;
}
