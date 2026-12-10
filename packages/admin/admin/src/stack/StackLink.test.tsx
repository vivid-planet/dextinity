import { createTheme } from "@mui/material/styles";
import { createMemoryHistory } from "history";
import type { ReactNode } from "react";
import { IntlProvider } from "react-intl";
import { Router } from "react-router";
import { render } from "test-utils";
import { afterEach, expect, test, vi } from "vitest";

import { MuiThemeProvider } from "../mui/ThemeProvider";
import { StackPage } from "./Page";
import { Stack } from "./Stack";
import { StackLink } from "./StackLink";
import { useStackSwitch } from "./Switch";

afterEach(() => {
    vi.restoreAllMocks();
});

function renderWithProviders(children: ReactNode) {
    return render(
        <IntlProvider locale="en">
            <MuiThemeProvider theme={createTheme()}>
                <Router history={createMemoryHistory({ initialEntries: ["/foo"] })}>{children}</Router>
            </MuiThemeProvider>
        </IntlProvider>,
    );
}

test("StackLink with switchApi from useStackSwitch links to the target page", () => {
    const consoleError = vi.spyOn(console, "error");

    function Story() {
        const [StackSwitch, switchApi] = useStackSwitch();
        return (
            <>
                <StackLink pageName="page2" payload="foo" switchApi={switchApi}>
                    link to page2
                </StackLink>
                <Stack topLevelTitle="Stack">
                    <StackSwitch>
                        <StackPage name="page1">page1</StackPage>
                        <StackPage name="page2">page2</StackPage>
                    </StackSwitch>
                </Stack>
            </>
        );
    }

    const rendered = renderWithProviders(<Story />);

    expect(rendered.getByText("link to page2").getAttribute("href")).toBe("/foo/page2");
    expect(consoleError).not.toHaveBeenCalledWith("apiRef is not attached to a StackSwitch component");
});

test("StackLink with switchApi that is never attached to a StackSwitch logs an error", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    function Story() {
        const [, switchApi] = useStackSwitch();
        return (
            <StackLink pageName="page2" payload="foo" switchApi={switchApi}>
                link to page2
            </StackLink>
        );
    }

    renderWithProviders(<Story />);

    expect(consoleError).toHaveBeenCalledWith("apiRef is not attached to a StackSwitch component");
});
