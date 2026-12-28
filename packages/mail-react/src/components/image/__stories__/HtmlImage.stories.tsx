import type { Meta, StoryObj } from "@storybook/react-vite";

import { MjmlColumn, MjmlRaw } from "../../../index.js";
import { MjmlSection } from "../../section/MjmlSection.js";
import { HtmlImage } from "../HtmlImage.js";

type Story = StoryObj<typeof HtmlImage>;

const config: Meta<typeof HtmlImage> = {
    title: "Components/HtmlImage",
    component: HtmlImage,
    tags: ["autodocs"],
    args: {
        width: 536,
        height: 268,
        alt: "Placeholder image",
    },
    argTypes: {
        src: { control: false },
        width: { control: false },
        height: { control: false },
        borderRadius: { control: "number" },
    },
};

export default config;

export const Default: Story = {
    render: (args) => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlRaw>
                    <tr>
                        <td>
                            <HtmlImage {...args} src="https://picsum.photos/seed/html-image/536/268" />
                        </td>
                    </tr>
                </MjmlRaw>
            </MjmlColumn>
        </MjmlSection>
    ),
};

export const FullWidth: Story = {
    args: {
        width: 600,
        height: 300,
    },
    render: (args) => (
        <MjmlSection>
            <MjmlColumn>
                <MjmlRaw>
                    <tr>
                        <td>
                            <HtmlImage {...args} src="https://picsum.photos/seed/html-image-full-width/600/300" />
                        </td>
                    </tr>
                </MjmlRaw>
            </MjmlColumn>
        </MjmlSection>
    ),
};

export const RoundedCorners: Story = {
    args: {
        borderRadius: 16,
    },
    parameters: {
        docs: {
            description: {
                story: "Rounds the image corners through the `borderRadius` prop.",
            },
        },
    },
    render: (args) => (
        <MjmlSection indent>
            <MjmlColumn>
                <MjmlRaw>
                    <tr>
                        <td>
                            <HtmlImage {...args} src="https://picsum.photos/seed/html-image-rounded/536/268" />
                        </td>
                    </tr>
                </MjmlRaw>
            </MjmlColumn>
        </MjmlSection>
    ),
};
