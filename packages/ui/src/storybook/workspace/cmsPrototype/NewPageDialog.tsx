import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { Field } from "../../../components/field/Field";
import { Select } from "../../../components/select/Select";
import { flattenPages, type SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import { formPath, getPageSettingsErrors, hasPageSettingsErrors, PageSettingsFields, type PageSettingsForm } from "./PageSettingsFields";
import { type DocumentType, findRedirectedPaths, findTrail, localParentPath } from "./pageTreeState";

const topLevel = "top-level";

export interface NewPage {
    parentId: string | null;
    name: string;
    path: string;
    documentType: DocumentType;
    hiddenInMenu: boolean;
}

/** Remounted for each opening, so it starts empty below the page that was active in the tree. */
export function NewPageDialog({
    open,
    onOpenChange,
    pages,
    defaultParentId,
    onCreate,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pages: SitePage[];
    defaultParentId: string | null;
    onCreate: (page: NewPage) => void;
}) {
    const [form, setForm] = useState<PageSettingsForm>({
        name: "",
        slug: "",
        linkTarget: "",
        documentType: "page",
        hiddenInMenu: false,
        isSlugEdited: false,
    });
    const [parentId, setParentId] = useState(defaultParentId ?? topLevel);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const { redirects } = useCmsSite();

    const allPages = flattenPages(pages);
    const parentOptions = [{ value: topLevel, label: "Top level" }, ...allPages.map((page) => ({ value: page.id, label: page.label }))];
    const parent = parentId === topLevel ? undefined : allPages.find((page) => page.id === parentId);
    const parentPath = parent == null ? "" : localParentPath([...(findTrail(pages, parent.id) ?? []), parent]);
    const path = formPath(form, parentPath);
    const isPathTaken = form.documentType !== "link" && allPages.some((page) => page.path === path);
    const redirectedPaths = form.documentType !== "link" ? findRedirectedPaths(redirects, [path]) : [];
    const errors = getPageSettingsErrors(form, { isSubmitted, isPathTaken, redirectedPaths });

    function create() {
        setIsSubmitted(true);
        if (hasPageSettingsErrors(getPageSettingsErrors(form, { isSubmitted: true, isPathTaken, redirectedPaths }))) {
            return;
        }
        onCreate({
            parentId: parentId === topLevel ? null : parentId,
            name: form.name.trim(),
            path,
            documentType: form.documentType,
            hiddenInMenu: form.hiddenInMenu,
        });
        onOpenChange(false);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="New page"
            description="The page starts unpublished, so you can fill it before it goes live."
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={create}>Create page</Button>
                </>
            }
        >
            <form
                className={styles.newPageForm}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    create();
                }}
            >
                <PageSettingsFields
                    form={form}
                    onChange={setForm}
                    parentPath={parentPath}
                    errors={errors}
                    autoFocus
                    parentField={
                        <Field label="Parent page">
                            <Select
                                name="parent"
                                value={parentId}
                                onChange={(value) => setParentId(value ?? topLevel)}
                                options={parentOptions}
                                searchable
                            />
                        </Field>
                    }
                />
                <button type="submit" hidden />
            </form>
        </Dialog>
    );
}
