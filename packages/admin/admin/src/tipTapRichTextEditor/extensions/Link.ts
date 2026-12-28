import { Mark, mergeAttributes } from "@tiptap/core";

import { createJsonDataAttribute, parseJsonData } from "./jsonDataAttribute";

export const Link = Mark.create({
    name: "link",
    inclusive: false,
    excludes: "",

    addAttributes() {
        return {
            data: createJsonDataAttribute("data-cms-link"),
        };
    },

    parseHTML() {
        return [{ tag: "a[data-cms-link]", getAttrs: (element) => (parseJsonData(element.getAttribute("data-cms-link")) === null ? false : null) }];
    },

    renderHTML({ HTMLAttributes }) {
        return [
            "a",
            mergeAttributes(HTMLAttributes, {
                style: "color: inherit; text-decoration: underline; cursor: pointer;",
            }),
            0,
        ];
    },

    addCommands() {
        return {
            setLinkData:
                (attrs) =>
                ({ commands }) =>
                    commands.setMark(this.name, attrs),
            unsetLinkData:
                () =>
                ({ commands }) =>
                    commands.unsetMark(this.name),
        };
    },
});
