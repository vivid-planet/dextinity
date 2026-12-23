import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlColumn } from "../../../index.js";
import { createTheme } from "../../../theme/createTheme.js";
import { MjmlMailRoot } from "../../mailRoot/MjmlMailRoot.js";
import { MjmlSection } from "../../section/MjmlSection.js";
import { MjmlText } from "../../text/MjmlText.js";
import { HtmlInlineLink } from "../HtmlInlineLink.js";

type Story = StoryObj<typeof HtmlInlineLink>;

const config: Meta<typeof HtmlInlineLink> = {
    title: "Components/HtmlInlineLink",
    component: HtmlInlineLink,
    tags: ["autodocs"],
};

export default config;

export const InText: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                fontFamily: "Arial, sans-serif",
                fontSize: "16px",
                lineHeight: "24px",
                color: "#333333",
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection>
                    <MjmlColumn>
                        <MjmlText>
                            Visit our <HtmlInlineLink href="https://example.com">website</HtmlInlineLink> for more information.
                        </MjmlText>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

/**
 * Using `!important` overrides the component's responsive `inherit !important`
 * reset, ensuring the custom color persists on both desktop and mobile.
 */
export const CustomColorOverride: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                fontFamily: "Arial, sans-serif",
                fontSize: "16px",
                color: "#333333",
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection>
                    <MjmlColumn>
                        <MjmlText>
                            Click{" "}
                            <HtmlInlineLink href="https://example.com" style={{ color: "#0066cc !important" }}>
                                here
                            </HtmlInlineLink>{" "}
                            to continue.
                        </MjmlText>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};

export const WithTextVariants: Story = {
    parameters: { mailRoot: false },
    render: () => {
        const theme = createTheme({
            text: {
                fontFamily: "Arial, sans-serif",
                color: "#333333",
                variants: {
                    heading: { fontSize: "32px", fontWeight: 700, lineHeight: "40px" },
                    body: { fontSize: "16px", lineHeight: "24px" },
                },
            },
        });

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection>
                    <MjmlColumn>
                        <MjmlText variant="heading" bottomSpacing>
                            Welcome to <HtmlInlineLink href="https://example.com">our platform</HtmlInlineLink>
                        </MjmlText>
                        <MjmlText variant="body">
                            Explore our <HtmlInlineLink href="https://example.com/features">features</HtmlInlineLink> and start building today.
                        </MjmlText>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};
