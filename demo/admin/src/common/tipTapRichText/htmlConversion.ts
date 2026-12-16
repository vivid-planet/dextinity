import { getTipTapRichTextExtensions, type TipTapRichTextContent, type TipTapRichTextEditorOptions } from "@dextinity/admin";
import { type Attributes, type Extensions, generateHTML, generateJSON, Mark, Node } from "@tiptap/core";

export interface UrlLinkData {
    url: string;
}

/**
 * The editor's extensions, changed so that its HTML is the stored HTML: a link is a plain `href`, and a
 * text block is identified by its tag instead of its name, so the options must give every text block a
 * tag of its own.
 */
function getStorageExtensions(options: TipTapRichTextEditorOptions): Extensions {
    return getTipTapRichTextExtensions(options).map((extension) => {
        if (extension instanceof Mark && extension.name === "link") {
            return extension.extend({
                addAttributes() {
                    return {
                        data: {
                            default: null,
                            parseHTML: (element: HTMLElement): UrlLinkData => ({ url: element.getAttribute("href") ?? "" }),
                            renderHTML: ({ data }: { data: UrlLinkData | null }) => ({ href: data?.url ?? "" }),
                        },
                    };
                },
                parseHTML() {
                    return [{ tag: "a[href]" }];
                },
                renderHTML({ HTMLAttributes }) {
                    return ["a", HTMLAttributes, 0];
                },
            });
        }

        if (extension instanceof Node && extension.name === "textBlock") {
            return extension.extend({
                addAttributes() {
                    const attributes: Attributes = this.parent?.() ?? {};
                    return { ...attributes, textBlock: { ...attributes.textBlock, renderHTML: () => ({}) } };
                },
            });
        }

        return extension;
    });
}

export function createTipTapRichTextHtmlConverter(options: TipTapRichTextEditorOptions) {
    const extensions = getStorageExtensions(options);

    return {
        toHtml: (content: TipTapRichTextContent): string => generateHTML(content, extensions),
        fromHtml: (html: string): TipTapRichTextContent => generateJSON(html, extensions),
    };
}
