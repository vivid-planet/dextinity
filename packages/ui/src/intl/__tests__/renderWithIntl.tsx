import { render as baseRender, renderHook as baseRenderHook, type RenderHookResult, type RenderResult } from "@testing-library/react";
import type { PropsWithChildren, ReactElement } from "react";
import { IntlProvider } from "react-intl";

function IntlWrapper({ children }: PropsWithChildren) {
    return <IntlProvider locale="en">{children}</IntlProvider>;
}

/** `render` for components with built-in texts, which need an `IntlProvider`. */
export function render(ui: ReactElement): RenderResult {
    return baseRender(ui, { wrapper: IntlWrapper });
}

/** `renderHook` for hooks with built-in texts, which need an `IntlProvider`. */
export function renderHook<Result>(callback: () => Result): RenderHookResult<Result, unknown> {
    return baseRenderHook(callback, { wrapper: IntlWrapper });
}
