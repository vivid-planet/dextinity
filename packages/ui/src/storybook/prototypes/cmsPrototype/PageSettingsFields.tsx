import type { ReactNode } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { Field } from "../../../components/field/Field";
import { Input } from "../../../components/input/Input";
import { Select } from "../../../components/select/Select";
import type { SitePage } from "./cmsData";
import {
    completeSlug,
    type DocumentType,
    documentTypeOf,
    type PageSettings,
    type PathChange,
    redirectingPathChanges,
    slugify,
} from "./pageTreeState";

const documentTypes: { value: DocumentType; label: string }[] = [
    { value: "page", label: "Page" },
    { value: "link", label: "Link" },
    { value: "predefined", label: "Predefined page" },
];

export interface PageSettingsForm extends PageSettings {
    /** Until the slug is edited, it follows the name. */
    isSlugEdited: boolean;
}

export function getInitialPageSettingsForm(page: SitePage): PageSettingsForm {
    const isLink = page.type === "link";
    return {
        name: page.label,
        slug: isLink ? slugify(page.label) : (page.path?.split("/").pop() ?? ""),
        linkTarget: isLink ? (page.path ?? "") : "",
        documentType: documentTypeOf(page),
        hiddenInMenu: page.hiddenInMenu ?? false,
        template: page.template,
        isSlugEdited: true,
    };
}

/** The complete path or URL the form gives the page. */
export function formPath(form: PageSettingsForm, parentPath: string) {
    return form.documentType === "link" ? form.linkTarget.trim() : `${parentPath}/${completeSlug(form.slug)}`;
}

export interface PageSettingsErrors {
    name?: string;
    address?: string;
}

/** Empty fields count only once the form was submitted; a taken or redirected path shows right away. */
export function getPageSettingsErrors(
    form: PageSettingsForm,
    {
        isSubmitted,
        isPathTaken,
        redirectedPaths = [],
        isHomePage = false,
    }: { isSubmitted: boolean; isPathTaken: boolean; redirectedPaths?: string[]; isHomePage?: boolean },
) {
    const errors: PageSettingsErrors = {};
    if (isSubmitted && form.name.trim() === "") {
        errors.name = "Enter a name.";
    }
    const isLink = form.documentType === "link";
    if (isLink && isSubmitted && !/^https?:\/\/\S+$/.test(form.linkTarget.trim())) {
        errors.address = "Enter an address that starts with https://.";
    } else if (!isLink && isSubmitted && completeSlug(form.slug) === "" && !isHomePage) {
        errors.address = "Enter a slug.";
    } else if (isPathTaken) {
        // A link has no path of its own; the paths of its subpages move up to the page above it
        errors.address = isLink ? "A subpage would get a path that another page already has." : "Another page already has this path.";
    } else if (redirectedPaths.length > 0) {
        errors.address = `A redirect leads away from “${redirectedPaths[0]}”. Delete it under Redirects to use the path.`;
    }
    return errors;
}

export function hasPageSettingsErrors(errors: PageSettingsErrors) {
    return errors.name != null || errors.address != null;
}

/**
 * The fields a page is created with and changed in later: name, address, document type and menu visibility. A link page gets the URL it
 * leads to instead of a slug.
 */
export function PageSettingsFields({
    form,
    onChange,
    parentPath,
    errors,
    isHomePage = false,
    readOnly = false,
    autoFocus = false,
    parentField,
}: {
    form: PageSettingsForm;
    onChange: (form: PageSettingsForm) => void;
    /** The path the slug continues from. */
    parentPath: string;
    errors: PageSettingsErrors;
    isHomePage?: boolean;
    /** Shows the settings without letting the user change them. */
    readOnly?: boolean;
    autoFocus?: boolean;
    /** Shown after the address, where creating a page chooses where it goes. */
    parentField?: ReactNode;
}) {
    return (
        <>
            <Field
                label="Name"
                required={!readOnly}
                readOnly={readOnly}
                state={errors.name != null ? "error" : "default"}
                validationMessage={errors.name}
            >
                <Input
                    name="name"
                    autoFocus={autoFocus}
                    value={form.name}
                    onChange={(event) =>
                        onChange({ ...form, name: event.target.value, slug: form.isSlugEdited ? form.slug : slugify(event.target.value) })
                    }
                />
            </Field>
            {form.documentType === "link" ? (
                <Field
                    label="Link target"
                    required={!readOnly}
                    readOnly={readOnly}
                    description="The page leads to this address, also from the menu."
                    state={errors.address != null ? "error" : "default"}
                    validationMessage={errors.address}
                >
                    <Input
                        name="linkTarget"
                        type="url"
                        placeholder="https://"
                        value={form.linkTarget}
                        onChange={(event) => onChange({ ...form, linkTarget: event.target.value })}
                    />
                </Field>
            ) : (
                <Field
                    label="Slug"
                    required={!isHomePage && !readOnly}
                    readOnly={isHomePage || readOnly}
                    prefix={`${parentPath}/`}
                    description={isHomePage ? "The home page is the root of the site." : `Complete path: example.com${formPath(form, parentPath)}`}
                    state={errors.address != null ? "error" : "default"}
                    validationMessage={errors.address}
                >
                    <Input
                        name="slug"
                        value={form.slug}
                        readOnly={isHomePage || readOnly}
                        onChange={(event) =>
                            onChange({ ...form, slug: slugify(event.target.value, { keepTrailingHyphen: true }), isSlugEdited: true })
                        }
                    />
                </Field>
            )}
            {parentField}
            <Field
                label="Document type"
                required={!isHomePage && !readOnly}
                readOnly={isHomePage || readOnly}
                description={isHomePage ? "The home page always stays a page." : undefined}
            >
                <Select
                    name="documentType"
                    readOnly={isHomePage || readOnly}
                    value={form.documentType}
                    onChange={(value) => onChange({ ...form, documentType: value ?? "page" })}
                    options={documentTypes}
                />
            </Field>
            <Field label="Menu visibility" layout="group" readOnly={readOnly}>
                <Checkbox name="hiddenInMenu" checked={form.hiddenInMenu} onChange={(hiddenInMenu) => onChange({ ...form, hiddenInMenu })}>
                    Hide in menu
                </Checkbox>
            </Field>
        </>
    );
}

/** What saving the settings does beyond the page itself: the content a link replaces, and the redirects a new path needs. */
export function PageSettingsConsequences({
    page,
    form,
    pathChanges,
    pages,
}: {
    page: SitePage;
    form: PageSettingsForm;
    pathChanges: PathChange[];
    /** The pages after saving. */
    pages: SitePage[];
}) {
    const subpageChanges = pathChanges.filter((pathChange) => pathChange.pageId !== page.id).length;
    const redirectCount = redirectingPathChanges(pathChanges, pages).length;
    return (
        <>
            {page.type !== "link" && form.documentType === "link" && <Banner color="warning">The page’s content is replaced by the link.</Banner>}
            {(subpageChanges > 0 || redirectCount > 0) && (
                <Banner color="info">
                    {subpageChanges > 0 ? `The address of ${subpageChanges === 1 ? "1 subpage" : `${subpageChanges} subpages`} changes along. ` : ""}
                    {redirectCount > 0 &&
                        `${redirectCount === 1 ? "1 redirect" : `${redirectCount} redirects`} from the old ${redirectCount === 1 ? "address" : "addresses"} will be created.`}
                </Banner>
            )}
        </>
    );
}
