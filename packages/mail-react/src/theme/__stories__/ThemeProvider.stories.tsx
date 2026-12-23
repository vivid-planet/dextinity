import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlMailRoot } from "../../components/mailRoot/MjmlMailRoot.js";
import { MjmlSection } from "../../components/section/MjmlSection.js";
import { MjmlColumn, MjmlText } from "../../index.js";
import { createBreakpoint } from "../createBreakpoint.js";
import { createTheme } from "../createTheme.js";
import { ThemeProvider } from "../ThemeProvider.js";

type Story = StoryObj<typeof ThemeProvider>;

const config: Meta<typeof ThemeProvider> = {
    title: "Components/ThemeProvider",
    component: ThemeProvider,
    tags: ["autodocs"],
};

export default config;

export const Basic: Story = {
    render: () => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlText>Using the default theme from the decorator.</MjmlText>
            </MjmlColumn>
        </MjmlSection>
    ),
};

export const CustomTheme: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            sizes: { bodyWidth: 400 },
            breakpoints: { mobile: createBreakpoint(360) },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlText>This email uses a 400px body width and 360px mobile breakpoint.</MjmlText>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};
