import { type FormEvent, useId, useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { RichTextEditor, type RichTextEditorProps } from "../../../components/richTextEditor/RichTextEditor";
import styles from "./cmsPrototype.module.scss";
import { completeLink, hasLinkTarget, hrefToLink, linkSummary, linkToHref, missingLink } from "./linkBlock";
import { LinkFields } from "./LinkFields";
import type { RichTextVariant } from "./pageBlocks";
import { inlineStyles } from "./richText";

/** Everything the preview's editing in place can add has to be here, too, as the editor drops formatting it doesn't have. */
const lineToolbar: RichTextEditorProps["toolbar"] = ["bold", "italic", "subscript", "superscript", "link", "nonBreakingSpace", "softHyphen"];

const variants: Record<RichTextVariant, Pick<RichTextEditorProps, "toolbar" | "inlineStyles" | "maxBlocks" | "minRows">> = {
    eyebrow: { toolbar: lineToolbar, maxBlocks: 1, minRows: 1 },
    headline: {
        toolbar: lineToolbar,
        inlineStyles: [{ name: inlineStyles.highlight, label: "Highlight", icon: "highlight" }],
        maxBlocks: 1,
        minRows: 2,
    },
    text: {
        toolbar: [
            "undoRedo",
            "blockType",
            "bold",
            "italic",
            "subscript",
            "superscript",
            "bulletList",
            "orderedList",
            "link",
            "nonBreakingSpace",
            "softHyphen",
        ],
        inlineStyles: [
            { name: inlineStyles.small, label: "Small text", icon: "minus" },
            { name: inlineStyles.large, label: "Large text", icon: "plus" },
        ],
        minRows: 8,
    },
    description: { toolbar: lineToolbar, maxBlocks: 1, minRows: 3 },
    quote: { toolbar: lineToolbar, minRows: 3 },
    cell: {
        toolbar: ["bold", "italic", "subscript", "superscript", "bulletList", "orderedList", "link", "nonBreakingSpace", "softHyphen"],
        minRows: 3,
    },
};

interface LinkRequest {
    fields: Record<string, string>;
    isNew: boolean;
    answer: (link: { href: string; text: string } | null) => void;
}

function LinkDialog({ request, onClose }: { request: LinkRequest; onClose: () => void }) {
    const [fields, setFields] = useState(request.fields);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const formId = useId();
    const close = (link: { href: string; text: string } | null) => {
        request.answer(link);
        onClose();
    };
    const submit = (event: FormEvent) => {
        event.preventDefault();
        // The dialog is inside the editor's own form for React
        event.stopPropagation();
        const completed = completeLink(fields);
        if (missingLink(completed) != null) {
            setIsSubmitted(true);
        } else {
            close({ href: linkToHref(completed), text: linkText(completed) });
        }
    };
    return (
        <Dialog
            open
            size="small"
            title={request.isNew ? "Add link" : "Edit link"}
            onOpenChange={(open) => !open && close(null)}
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => close(null)}>
                        Cancel
                    </Button>
                    <Button type="submit" form={formId} disabled={!hasLinkTarget(fields)}>
                        {request.isNew ? "Add link" : "Apply"}
                    </Button>
                </>
            }
        >
            <form id={formId} noValidate className={styles.linkDialogFields} onSubmit={submit}>
                <LinkFields id="rich-text-link" fields={fields} showErrors={isSubmitted} onChange={setFields} />
            </form>
        </Dialog>
    );
}

/** The text of a link added without selecting one: the page's name or the target itself. */
function linkText(fields: Record<string, string>) {
    return linkSummary(fields)?.split(" · ")[0] ?? "Link";
}

/** The editor for a block's rich text. Its links have the same targets as those of a button. */
export function RichTextField({
    name,
    variant,
    value,
    onChange,
}: {
    name: string;
    variant: RichTextVariant;
    value: string;
    onChange: (html: string) => void;
}) {
    const [request, setRequest] = useState<LinkRequest | null>(null);
    return (
        <>
            <RichTextEditor
                name={name}
                value={value}
                onChange={onChange}
                {...variants[variant]}
                onRequestLink={(href) =>
                    new Promise((answer) => {
                        setRequest({ fields: hrefToLink(href), isNew: href == null, answer });
                    })
                }
            />
            {request != null && <LinkDialog request={request} onClose={() => setRequest(null)} />}
        </>
    );
}
