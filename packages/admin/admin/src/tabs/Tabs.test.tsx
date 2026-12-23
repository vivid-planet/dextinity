import { createTheme } from "@mui/material/styles";
import { cleanup, render } from "test-utils";
import { afterEach, expect, test } from "vitest";

import { MuiThemeProvider } from "../mui/ThemeProvider";
import { Tab, Tabs } from "./Tabs";

afterEach(cleanup);

test("Tabs renders the Dextinity scroll buttons", () => {
    const rendered = render(
        <MuiThemeProvider theme={createTheme()}>
            <Tabs scrollButtons>
                <Tab label="Foo">foo</Tab>
                <Tab label="Bar">bar</Tab>
            </Tabs>
        </MuiThemeProvider>,
    );

    const scrollButtons = rendered.container.querySelectorAll(".DextinityAdminTabScrollButton-root");
    expect(scrollButtons).toHaveLength(2);
    scrollButtons.forEach((scrollButton) => {
        expect(scrollButton).not.toHaveAttribute("slots");
        expect(scrollButton).not.toHaveAttribute("slotprops");
    });
});
