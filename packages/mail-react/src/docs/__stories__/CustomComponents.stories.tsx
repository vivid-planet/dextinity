import type { Meta, StoryObj } from "@storybook/react-vite";
import clsx from "clsx";
import type { PropsWithChildren } from "react";

import { createTheme, css, HtmlText, MjmlColumn, MjmlMailRoot, MjmlRaw, MjmlSection, registerStyles, useTheme } from "../../index.js";

const config: Meta = {
    title: "Docs/Custom Component Examples",
    parameters: { mailRoot: false, docs: { source: { type: "code" } } },
};

export default config;

type Story = StoryObj;

/** Two feature cards. The colors and the text styles come from the theme. */
export const FeatureCardExample: Story = {
    tags: ["!dev"],
    render: () => {
        const theme = createTheme({
            colors: { background: { body: "#e0e0e0" } },
            text: {
                color: "#1a1a1a",
                defaultVariant: "body",
                variants: {
                    heading: {
                        fontSize: { default: "20px", mobile: "18px" },
                        lineHeight: { default: "28px", mobile: "24px" },
                        fontWeight: 700,
                        bottomSpacing: "8px",
                    },
                    body: { fontSize: { default: "14px", mobile: "13px" }, lineHeight: "22px" },
                },
            },
        });

        interface FeatureCardProps {
            title: string;
            description: string;
            highlighted?: boolean;
        }

        function FeatureCard({ title, description, highlighted }: FeatureCardProps) {
            const theme = useTheme();

            return (
                <MjmlSection indent paddingBottom={16}>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td>
                                    <table
                                        role="presentation"
                                        width="100%"
                                        border={0}
                                        cellPadding={0}
                                        cellSpacing={0}
                                        style={{
                                            borderCollapse: "separate",
                                            border: `1px solid ${theme.colors.background.body}`,
                                            borderRadius: "8px",
                                            backgroundColor: highlighted ? theme.colors.background.body : theme.colors.background.content,
                                        }}
                                    >
                                        <tbody>
                                            <tr>
                                                <td
                                                    className={clsx("featureCard", highlighted && "featureCard--highlighted")}
                                                    style={{ padding: "24px" }}
                                                >
                                                    <table role="presentation" width="100%" border={0} cellPadding={0} cellSpacing={0}>
                                                        <tbody>
                                                            <tr>
                                                                <HtmlText variant="heading" bottomSpacing className="featureCard__title">
                                                                    {title}
                                                                </HtmlText>
                                                            </tr>
                                                            <tr>
                                                                <HtmlText variant="body" className="featureCard__description">
                                                                    {description}
                                                                </HtmlText>
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            );
        }

        registerStyles(css`
            ${theme.breakpoints.mobile.belowMediaQuery} {
                .featureCard {
                    padding: 16px !important;
                }
            }
        `);

        return (
            <MjmlMailRoot theme={theme}>
                <FeatureCard title="Responsive layouts" description="Columns stack on mobile and stay side by side in Outlook." />
                <FeatureCard title="One theme" description="Text, buttons, and dividers take their look from one theme." highlighted />
            </MjmlMailRoot>
        );
    },
};

/** A badge (tag) in each variant. The colors and the text style come from the theme. */
export const BadgeExample: Story = {
    tags: ["!dev"],
    render: () => {
        const theme = createTheme({
            colors: { background: { body: "#e0e0e0" } },
            text: {
                color: "#1a1a1a",
                variants: {
                    badge: { fontSize: "12px", lineHeight: "16px", fontWeight: 700 },
                },
            },
        });

        type BadgeVariant = "strong" | "subtle";

        type BadgeProps = PropsWithChildren<{
            variant?: BadgeVariant;
        }>;

        function Badge({ variant = "strong", children }: BadgeProps) {
            const theme = useTheme();

            const colors = {
                strong: { background: theme.text.color, text: theme.colors.background.content },
                subtle: { background: theme.colors.background.body, text: theme.text.color },
            }[variant];

            return (
                <table role="presentation" border={0} cellPadding={0} cellSpacing={0} className={clsx("badge", `badge--${variant}`)}>
                    <tbody>
                        <tr>
                            <HtmlText
                                variant="badge"
                                {...{ bgcolor: colors.background }}
                                style={{ padding: "2px 6px", borderRadius: "5px", backgroundColor: colors.background, color: colors.text }}
                            >
                                {children}
                            </HtmlText>
                        </tr>
                    </tbody>
                </table>
            );
        }

        return (
            <MjmlMailRoot theme={theme}>
                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlRaw>
                            <tr>
                                <td style={{ paddingBottom: "8px" }}>
                                    <Badge>New</Badge>
                                </td>
                            </tr>
                            <tr>
                                <td>
                                    <Badge variant="subtle">Updated</Badge>
                                </td>
                            </tr>
                        </MjmlRaw>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
};
