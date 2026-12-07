import { MailRichTextBlock } from "@src/mail/blocks/MailRichTextBlock";
import { createBulletList, createParagraph, createRichText, loremIpsum } from "@src/storybook/blockFixtures";
import { MailRendererDecorator } from "@src/storybook/MailRendererDecorator";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

const meta: Meta<typeof MailRichTextBlock> = {
    title: "Blocks/Mail/MailRichTextBlock",
    component: MailRichTextBlock,
    decorators: [MailRendererDecorator],
    args: {
        data: createRichText(
            createParagraph("Title", "title"),
            createParagraph("Header", "header"),
            createParagraph(loremIpsum),
            createBulletList(["List item", "Another list item"]),
            createParagraph(loremIpsum, "small"),
            createBulletList(["Small list item", "Another small list item"], "small"),
        ),
    },
};

export default meta;
type Story = StoryObj<typeof MailRichTextBlock>;

export const Default: Story = {};
