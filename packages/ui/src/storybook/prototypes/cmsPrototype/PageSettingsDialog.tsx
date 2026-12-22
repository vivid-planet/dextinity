import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import type { SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import {
    getInitialPageSettingsForm,
    getPageSettingsErrors,
    hasPageSettingsErrors,
    PageSettingsConsequences,
    PageSettingsFields,
} from "./PageSettingsFields";
import { changePageSettings, findRedirectedPaths, findTrail, localParentPath, type PageSettings } from "./pageTreeState";

/**
 * Changes what a page was created with, except its parent, which moving changes. Remounted for each opening, so it starts with the page's
 * current settings.
 */
export function PageSettingsDialog({
    open,
    onOpenChange,
    pages,
    page,
    onSave,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pages: SitePage[];
    page: SitePage;
    onSave: (settings: PageSettings) => void;
}) {
    const [form, setForm] = useState(() => getInitialPageSettingsForm(page));
    const [isSubmitted, setIsSubmitted] = useState(false);
    const settings = { ...form, name: form.name.trim(), linkTarget: form.linkTarget.trim() };
    const settingsChange = changePageSettings(pages, page.id, settings);
    const { takenPaths } = settingsChange;
    const { redirects } = useCmsSite();
    const redirectedPaths = findRedirectedPaths(redirects, settingsChange.newPaths);
    const isHomePage = page.path === "/";
    const errors = getPageSettingsErrors(form, { isSubmitted, isPathTaken: takenPaths.length > 0, redirectedPaths, isHomePage });

    function save() {
        setIsSubmitted(true);
        if (
            hasPageSettingsErrors(getPageSettingsErrors(form, { isSubmitted: true, isPathTaken: takenPaths.length > 0, redirectedPaths, isHomePage }))
        ) {
            return;
        }
        onSave(settings);
        onOpenChange(false);
    }

    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={`Settings of “${page.label}”`}
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={save}>Save</Button>
                </>
            }
        >
            <form
                className={styles.newPageForm}
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    save();
                }}
            >
                <PageSettingsFields
                    form={form}
                    onChange={setForm}
                    parentPath={localParentPath(findTrail(pages, page.id) ?? [])}
                    errors={errors}
                    isHomePage={isHomePage}
                    autoFocus
                />
                <PageSettingsConsequences page={page} form={form} pathChanges={settingsChange.pathChanges} pages={settingsChange.pages} />
                <button type="submit" hidden />
            </form>
        </Dialog>
    );
}
