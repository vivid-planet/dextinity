import { isSafeHref } from "../../../components/richTextEditor/isSafeHref";

// Rich texts are HTML, as the RichTextEditor returns it

const inlineTags: Record<string, string> = { STRONG: "strong", B: "strong", EM: "em", I: "em", SUB: "sub", SUP: "sup" };
const blockTags = ["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI"];

export const inlineStyles = { highlight: "highlight", small: "small", large: "large" } as const;

function parse(html: string) {
    return new DOMParser().parseFromString(html, "text/html").body;
}

function escape(text: string) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function isBlock(node: Node) {
    return node instanceof Element && blockTags.includes(node.tagName);
}

function cleanInline(nodes: Node[]): string {
    return nodes
        .map((node) => {
            if (!(node instanceof Element)) {
                return node.nodeType === Node.TEXT_NODE ? escape(node.textContent ?? "") : "";
            }
            const content = cleanInline([...node.childNodes]);
            const tag = inlineTags[node.tagName];
            if (node.tagName === "BR") {
                return "<br>";
            }
            if (tag != null) {
                return `<${tag}>${content}</${tag}>`;
            }
            if (node.tagName === "A") {
                const href = node.getAttribute("href") ?? "";
                return isSafeHref(href) ? `<a href="${escape(href)}">${content}</a>` : content;
            }
            for (const attribute of ["data-inline-style", "data-type"]) {
                const value = node.getAttribute(attribute);
                if (value != null) {
                    return `<span ${attribute}="${escape(value)}">${content}</span>`;
                }
            }
            return content;
        })
        .join("");
}

/** Blocks as they are, and the text between them as paragraphs, e.g. what was typed into an empty text. */
function cleanBlocks(nodes: Node[]): string {
    let html = "";
    let inline: Node[] = [];
    const endParagraph = () => {
        const content = cleanInline(inline);
        if (content.trim() !== "") {
            html += `<p>${content}</p>`;
        }
        inline = [];
    };
    for (const node of nodes) {
        if (!isBlock(node) || !(node instanceof Element)) {
            inline.push(node);
            continue;
        }
        endParagraph();
        const children = [...node.childNodes];
        if (node.tagName === "UL" || node.tagName === "OL" || node.tagName === "LI") {
            const tag = node.tagName.toLowerCase();
            html += `<${tag}>${cleanBlocks(children)}</${tag}>`;
        } else if (children.some(isBlock)) {
            html += cleanBlocks(children);
        } else {
            const tag = node.tagName === "DIV" ? "p" : node.tagName.toLowerCase();
            const content = cleanInline(children);
            html += `<${tag}>${content === "<br>" ? "" : content}</${tag}>`;
        }
    }
    endParagraph();
    return html;
}

/** Only the formatting the blocks know, e.g. after editing the text in the preview, where browsers add their own. */
export function cleanRichText(html: string) {
    const cleaned = cleanBlocks([...parse(html).childNodes]);
    return plainText(cleaned) === "" ? "" : cleaned;
}

/** The content of a rich text with a single paragraph, to show it inside a heading or a line of text. Several ones become one. */
export function inlineContent(html: string) {
    const nodes = [...parse(html).childNodes].flatMap((node, index) =>
        isBlock(node) ? [...(index > 0 ? [document.createTextNode(" ")] : []), ...node.childNodes] : [node],
    );
    return cleanInline(nodes);
}

/** The text without its formatting, each paragraph, heading, and list item on its own line. */
export function plainText(html: string | undefined) {
    if (html == null || html === "") {
        return "";
    }
    const body = parse(html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h[1-6]|li)>/gi, "$&\n"));
    return (body.textContent ?? "")
        .replace(/\u00ad/g, "")
        .replace(/\u00a0/g, " ")
        .replace(/\n\s*\n/g, "\n")
        .trim();
}

export function paragraphs(...texts: string[]) {
    return texts.map((text) => `<p>${escape(text)}</p>`).join("");
}

export function bulletList(...items: string[]) {
    return `<ul>${items.map((item) => `<li><p>${escape(item)}</p></li>`).join("")}</ul>`;
}
