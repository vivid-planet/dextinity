import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlColumn, MjmlSpacer } from "../../../index.js";
import { registerStyles } from "../../../styles/registerStyles.js";
import { createTheme } from "../../../theme/createTheme.js";
import { css } from "../../../utils/css.js";
import { MjmlMailRoot } from "../../mailRoot/MjmlMailRoot.js";
import { MjmlSection } from "../../section/MjmlSection.js";
import { MjmlButton } from "../MjmlButton.js";

type Story = StoryObj<typeof MjmlButton>;

const config: Meta<typeof MjmlButton> = {
    title: "Components/MjmlButton",
    component: MjmlButton,
    tags: ["autodocs"],
    args: {
        href: "https://example.com",
        children: "Click me",
    },
    argTypes: {
        variant: { control: "text" },
        fullWidth: { control: "boolean" },
        align: { control: "inline-radio", options: ["left", "center", "right"] },
        href: { control: "text" },
    },
    render: (args) => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlButton {...args} />
            </MjmlColumn>
        </MjmlSection>
    ),
};

export default config;

export const Default: Story = {};

export const WithVariants: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            button: {
                defaultVariant: "primary",
                variants: {
                    primary: { backgroundColor: "#5B4FC7", color: "#FFFFFF" },
                    secondary: { backgroundColor: "#EEEEEE", color: "#222222" },
                    tertiary: { backgroundColor: "#FFFFFF", border: "3px solid #5B4FC7", color: "#5B4FC7" },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com">Primary (default)</MjmlButton>
                        <MjmlSpacer height="16px" />
                        <MjmlButton href="https://example.com" variant="secondary">
                            Secondary
                        </MjmlButton>
                        <MjmlSpacer height="16px" />
                        <MjmlButton href="https://example.com" variant="tertiary">
                            Tertiary
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const ResponsiveVariants: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            button: {
                variants: {
                    primary: {
                        backgroundColor: "#5B4FC7",
                        color: "#FFFFFF",
                        fontSize: { default: "16px", mobile: "13px" },
                        padding: { default: "14px 32px", mobile: "10px 20px" },
                    },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com" variant="primary">
                            Shrinks on mobile
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const DefaultVariant: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            button: {
                defaultVariant: "primary",
                variants: {
                    primary: { backgroundColor: "#5B4FC7", color: "#FFFFFF" },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com">Uses the default &quot;primary&quot; variant</MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/**
 * The gradient comes from a theme variant. `backgroundColor` is the solid fallback
 * for clients that don't render the gradient (notably Outlook).
 */
export const GradientBackground: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            button: {
                variants: {
                    gradient: {
                        backgroundColor: "#5B4FC7",
                        backgroundImage: "linear-gradient(to right, #5B4FC7, #FF6B6B)",
                        color: "#FFFFFF",
                    },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com" variant="gradient">
                            Gradient button
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const HoverAndActiveState: Story = {
    parameters: { mailRoot: false },
    render: () => {
        registerStyles(css`
            .interactiveButton a:hover {
                background-color: #3a2e9c !important;
            }
            .interactiveButton a:active {
                background-color: #eceafb !important;
                border-color: #5b4fc7 !important;
                color: #5b4fc7 !important;
            }
        `);

        return (
            <MjmlMailRoot>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton
                            href="https://example.com"
                            backgroundColor="#5B4FC7"
                            color="#FFFFFF"
                            border="2px solid #5B4FC7"
                            className="interactiveButton"
                        >
                            Hover and press me
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const FullWidth: Story = {
    render: () => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlButton href="https://example.com" fullWidth>
                    Full-width button
                </MjmlButton>
            </MjmlColumn>
        </MjmlSection>
    ),
};

export const FullWidthOnMobile: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme();

        registerStyles(css`
            ${theme.breakpoints.mobile.belowMediaQuery} {
                .mobileFullWidth,
                .mobileFullWidth table {
                    width: 100% !important;
                }
                .mobileFullWidth a {
                    display: block !important;
                    text-align: center !important;
                }
            }
        `);

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com" className="mobileFullWidth">
                            Full width on mobile only
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const Alignment: Story = {
    render: () => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlButton href="https://example.com" align="left">
                    Left
                </MjmlButton>
                <MjmlSpacer height="16px" />
                <MjmlButton href="https://example.com" align="center">
                    Center
                </MjmlButton>
                <MjmlSpacer height="16px" />
                <MjmlButton href="https://example.com" align="right">
                    Right
                </MjmlButton>
            </MjmlColumn>
        </MjmlSection>
    ),
};

export const FullWidthGradient: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            button: {
                variants: {
                    gradient: {
                        backgroundColor: "#5B4FC7",
                        backgroundImage: "linear-gradient(to right, #5B4FC7, #FF6B6B)",
                        color: "#FFFFFF",
                    },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlButton href="https://example.com" variant="gradient" fullWidth>
                            Full-width gradient button
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const IconBeforeText: Story = {
    render: () => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlButton href="https://example.com">
                    <table
                        role="presentation"
                        cellPadding={0}
                        cellSpacing={0}
                        border={0}
                        style={{ display: "inline-block", verticalAlign: "middle" }}
                    >
                        <tbody>
                            <tr>
                                <td valign="middle" style={{ paddingRight: "8px", fontSize: "0" }}>
                                    <img
                                        src="https://picsum.photos/seed/buttonicon/18/18"
                                        alt=""
                                        width={18}
                                        height={18}
                                        style={{ display: "block" }}
                                    />
                                </td>
                                <td valign="middle" style={{ color: "#FFFFFF", textDecoration: "none" }}>
                                    Icon before text
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </MjmlButton>
            </MjmlColumn>
        </MjmlSection>
    ),
};
