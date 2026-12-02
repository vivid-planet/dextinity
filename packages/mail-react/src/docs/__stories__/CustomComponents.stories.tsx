import type { Meta, StoryObj } from "@storybook/react-vite";
import clsx from "clsx";

import { css, HtmlText, MjmlColumn, MjmlRaw, MjmlSection, registerStyles, useTheme } from "../../index.js";
import { createTheme } from "../../theme/createTheme.js";

const exampleTheme = createTheme({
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

const config: Meta = {
    title: "Docs/Custom Component Examples",
    parameters: { theme: exampleTheme },
};

export default config;

type Story = StoryObj;

interface FeatureCardProps {
    title: string;
    description: string;
    highlighted?: boolean;
}

function FeatureCard({ title, description, highlighted = false }: FeatureCardProps) {
    const theme = useTheme();

    return (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlRaw>
                    <tr>
                        <td
                            className={clsx("featureCard", highlighted && "featureCard--highlighted")}
                            style={{
                                padding: "24px",
                                border: `1px solid ${theme.colors.background.body}`,
                                borderRadius: "8px",
                                backgroundColor: highlighted ? theme.colors.background.body : theme.colors.background.content,
                            }}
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
                </MjmlRaw>
            </MjmlColumn>
        </MjmlSection>
    );
}

registerStyles(
    (theme) => css`
        ${theme.breakpoints.mobile.belowMediaQuery} {
            .featureCard {
                padding: 16px !important;
            }
        }
    `,
);

/** Two feature cards. The colors and the text styles come from the theme. */
export const FeatureCardExample: Story = {
    tags: ["!dev"],
    render: () => (
        <>
            <FeatureCard title="Responsive layouts" description="Columns stack on mobile and stay side by side in Outlook." />
            <FeatureCard title="One theme" description="Text, buttons, and dividers take their look from one theme." highlighted />
        </>
    ),
};
