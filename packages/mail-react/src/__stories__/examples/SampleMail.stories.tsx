import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlButton } from "../../components/button/MjmlButton.js";
import { MjmlDivider } from "../../components/divider/MjmlDivider.js";
import { MjmlImage } from "../../components/image/MjmlImage.js";
import { MjmlMailRoot } from "../../components/mailRoot/MjmlMailRoot.js";
import { MjmlSection } from "../../components/section/MjmlSection.js";
import { MjmlStyle } from "../../components/style/MjmlStyle.js";
import { MjmlText } from "../../components/text/MjmlText.js";
import { MjmlColumn } from "../../index.js";
import { createTheme } from "../../theme/createTheme.js";
import { ThemeProvider } from "../../theme/ThemeProvider.js";
import type { Theme } from "../../theme/themeTypes.js";
import { css } from "../../utils/css.js";

const config: Meta = {
    title: "Examples/Sample Mail",
    parameters: { mailRoot: false },
};

export default config;

type Story = StoryObj;

/** A complete marketing mail: a header, a hero image, a text with a button, two cards in columns, a highlighted box, and a footer. */
export const Default = {
    render: () => {
        const fontFamily = "Arial, sans-serif";

        const theme = createTheme({
            sizes: { bodyWidth: 600, contentIndentation: { default: 40, mobile: 20 } },
            colors: { background: { body: "#F4F4FA", content: "#FFFFFF" } },
            text: {
                fontFamily,
                color: "#1C1A3A",
                defaultVariant: "body",
                variants: {
                    brand: { fontSize: "20px", lineHeight: "32px", fontWeight: 800, letterSpacing: "-0.02em" },
                    eyebrow: {
                        fontSize: "12px",
                        lineHeight: "16px",
                        fontWeight: 700,
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                        color: "#403AF2",
                        bottomSpacing: "10px",
                    },
                    heading: {
                        fontSize: { default: "30px", mobile: "24px" },
                        lineHeight: { default: "36px", mobile: "30px" },
                        fontWeight: 800,
                        letterSpacing: "-0.02em",
                    },
                    subheading: { fontSize: "18px", lineHeight: "24px", fontWeight: 700, bottomSpacing: "8px" },
                    body: { fontSize: "16px", lineHeight: "24px", bottomSpacing: "24px" },
                    caption: { fontSize: "13px", lineHeight: "20px", color: "#6B6A80", bottomSpacing: "12px" },
                    footer: { fontSize: "12px", lineHeight: "18px", color: "#6B6A80" },
                },
            },
            button: {
                fontFamily,
                fontWeight: 700,
                fontSize: "15px",
                lineHeight: "20px",
                borderRadius: "999px",
                padding: "14px 28px",
                defaultVariant: "primary",
                variants: {
                    primary: {
                        backgroundColor: "#403AF2",
                        backgroundImage: "linear-gradient(110deg, #403AF2 0%, #7B4DF5 45%, #0FD1C7 100%)",
                        color: "#FFFFFF",
                    },
                    accent: {
                        backgroundColor: "#F26B3A",
                        backgroundImage: "linear-gradient(110deg, #E8432E 0%, #F26B3A 45%, #FFB347 100%)",
                        color: "#FFFFFF",
                    },
                    secondary: { backgroundColor: "#ECEBFE", color: "#403AF2", padding: "10px 20px", fontSize: "14px" },
                },
            },
            divider: { height: 1, backgroundColor: "#E4E3F0" },
        });

        const headerTheme: Theme = {
            ...theme,
            text: { ...theme.text, color: "#FFFFFF" },
            colors: { ...theme.colors, background: { ...theme.colors.background, content: "#15133D" } },
        };

        const highlightTheme: Theme = {
            ...theme,
            colors: { ...theme.colors, background: { ...theme.colors.background, content: "#FFE9DD" } },
        };

        const cards = [
            {
                title: "Responsive layouts",
                text: "Columns stack on mobile and stay side by side in Outlook.",
                imageSeed: "mail-react-showcase-layouts",
            },
            {
                title: "One theme",
                text: "Text, buttons, and dividers take their look from one theme.",
                imageSeed: "mail-react-showcase-theme",
            },
        ];

        const cardColumnGap = 20;
        const logoSize = 32;

        const cardsSectionStyles = css`
            ${theme.breakpoints.mobile.belowMediaQuery} {
                .cardsSection__column {
                    display: block !important;
                    width: 100% !important;
                    max-width: 100% !important;
                }

                .cardsSection__column > table > tbody > tr > td {
                    padding-left: 0 !important;
                    padding-right: 0 !important;
                }

                .cardsSection__column--first {
                    margin-bottom: 28px !important;
                }
            }
        `;

        return (
            <MjmlMailRoot theme={theme} head={<MjmlStyle>{cardsSectionStyles}</MjmlStyle>}>
                <ThemeProvider theme={headerTheme}>
                    <MjmlSection indent paddingTop={20} paddingBottom={20}>
                        <MjmlColumn>
                            <MjmlText variant="brand">
                                <img
                                    src="dextinity-logo-on-15133d.png"
                                    width={logoSize}
                                    height={logoSize}
                                    alt=""
                                    style={{ display: "inline-block", marginRight: 10, border: 0, verticalAlign: "middle" }}
                                />
                                <span style={{ verticalAlign: "middle" }}>Dextinity</span>
                            </MjmlText>
                        </MjmlColumn>
                    </MjmlSection>
                </ThemeProvider>

                <MjmlSection>
                    <MjmlColumn>
                        <MjmlImage src="https://picsum.photos/seed/mail-react-showcase-hero/1200/560" width={600} height={280} alt="" />
                    </MjmlColumn>
                </MjmlSection>

                <MjmlSection indent paddingTop={36} paddingBottom={36}>
                    <MjmlColumn>
                        <MjmlText variant="eyebrow" bottomSpacing>
                            @dextinity/mail-react
                        </MjmlText>
                        <MjmlText variant="heading" bottomSpacing>
                            Build emails the way you build your site
                        </MjmlText>
                        <MjmlText bottomSpacing>
                            Write React components, set your brand once in a theme, and get HTML that works in Outlook, Gmail, and Apple Mail.
                        </MjmlText>
                        <MjmlButton variant="primary" align="left" href="https://example.com">
                            Get started
                        </MjmlButton>
                    </MjmlColumn>
                </MjmlSection>

                <MjmlSection indent>
                    <MjmlColumn>
                        <MjmlDivider />
                    </MjmlColumn>
                </MjmlSection>

                <MjmlSection indent paddingTop={36} paddingBottom={36} disableResponsiveBehavior className="cardsSection">
                    {cards.map(({ title, text, imageSeed }, index) => {
                        const isFirst = index === 0;
                        return (
                            <MjmlColumn
                                key={title}
                                className={isFirst ? "cardsSection__column cardsSection__column--first" : "cardsSection__column"}
                                paddingRight={isFirst ? cardColumnGap / 2 : 0}
                                paddingLeft={isFirst ? 0 : cardColumnGap / 2}
                            >
                                <MjmlImage
                                    src={`https://picsum.photos/seed/${imageSeed}/700/460`}
                                    width={250}
                                    height={164}
                                    fluidOnMobile
                                    borderRadius="12px"
                                    alt=""
                                    paddingBottom={16}
                                />
                                <MjmlText variant="subheading" bottomSpacing>
                                    {title}
                                </MjmlText>
                                <MjmlText variant="caption" bottomSpacing>
                                    {text}
                                </MjmlText>
                                <MjmlButton variant="secondary" align="left" href="https://example.com">
                                    Learn more
                                </MjmlButton>
                            </MjmlColumn>
                        );
                    })}
                </MjmlSection>

                <ThemeProvider theme={highlightTheme}>
                    <MjmlSection indent paddingTop={32} paddingBottom={32}>
                        <MjmlColumn>
                            <MjmlText variant="subheading" align="center" bottomSpacing>
                                Preview every mail in Storybook
                            </MjmlText>
                            <MjmlText variant="caption" align="center" bottomSpacing>
                                Check each mail at mobile and desktop width, see the MJML warnings, and copy the HTML for a test send.
                            </MjmlText>
                            <MjmlButton variant="accent" align="center" href="https://example.com" paddingTop={8}>
                                Open the docs
                            </MjmlButton>
                        </MjmlColumn>
                    </MjmlSection>
                </ThemeProvider>

                <MjmlSection indent backgroundColor={theme.colors.background.body} paddingTop={28} paddingBottom={28}>
                    <MjmlColumn>
                        <MjmlText variant="footer" align="center">
                            <strong>Vivid Planet Software GmbH</strong>
                            <br />
                            Hopfgartenstraße 10 · 5302 Henndorf am Wallersee · Austria
                            <br />
                            You get this mail because you subscribed to our newsletter.
                        </MjmlText>
                    </MjmlColumn>
                </MjmlSection>
            </MjmlMailRoot>
        );
    },
} satisfies Story;
