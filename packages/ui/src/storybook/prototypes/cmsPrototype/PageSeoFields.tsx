import { useState } from "react";

import { Button } from "../../../components/button/Button";
import { Field } from "../../../components/field/Field";
import { FieldActions } from "../../../components/fieldActions/FieldActions";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { Picker } from "../../../components/picker/Picker";
import { Section } from "../../../components/section/Section";
import { Select } from "../../../components/select/Select";
import { Switch } from "../../../components/switch/Switch";
import { Textarea } from "../../../components/textarea/Textarea";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { AssetDialog } from "./AssetDialog";
import type { Asset, SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";

interface AlternateLink {
    id: string;
    language: string;
    url: string;
}

export interface SeoForm {
    metaTitle: string;
    metaDescription: string;
    socialTitle: string;
    socialDescription: string;
    socialImage: Asset | null;
    isInSitemap: boolean;
    priority: string;
    changeFrequency: string;
    canonicalUrl: string;
    alternateLinks: AlternateLink[];
    structuredData: string;
}

export function initialSeoForm(page: SitePage): SeoForm {
    return {
        metaTitle: `${page.label} · Example Inc.`,
        metaDescription: "Software that lasts: content management, commerce, and analytics from Vienna.",
        socialTitle: "",
        socialDescription: "",
        socialImage: null,
        isInSitemap: true,
        priority: "0.5",
        changeFrequency: "weekly",
        canonicalUrl: "",
        alternateLinks: [],
        structuredData: "",
    };
}

const titleLength = 60;
const descriptionLength = 160;
const siteUrl = "https://example.com";

/** The page's address; a link in the page tree has one of its own, e.g. another website. */
function pageUrl({ path }: SitePage) {
    const address = path ?? "/";
    if (!URL.canParse(address, siteUrl)) {
        // The page settings accept any address, so a mistyped one is shown as it was entered
        return { href: address, host: address, pathname: "/" };
    }
    const { href, host, pathname } = new URL(address, siteUrl);
    return { href, host, pathname };
}

const priorities = ["0.1", "0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1.0"].map((value) => ({
    value,
    label: value === "0.5" ? "0.5 · default" : value,
}));
const changeFrequencies = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"].map((value) => ({
    value,
    label: value[0].toUpperCase() + value.slice(1),
}));
const languages = [
    { value: "de-AT", label: "German · Austria" },
    { value: "de-DE", label: "German · Germany" },
    { value: "en", label: "English" },
    { value: "fr", label: "French" },
    { value: "x-default", label: "Any other language" },
];

const translations: Record<string, string> = {
    "Home · Example Inc.": "Startseite · Example Inc.",
    "Software that lasts: content management, commerce, and analytics from Vienna.":
        "Software, die bleibt: Content-Management, Commerce und Analytics aus Wien.",
};

async function translateToGerman(value: string) {
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    return translations[value] ?? `${value} (DE)`;
}

function suggestionFor(page: SitePage, key: "metaTitle" | "metaDescription" | "socialTitle" | "socialDescription") {
    switch (key) {
        case "metaTitle":
            return `${page.label}: one content base for all channels | Example Inc.`;
        case "socialTitle":
            return `${page.label}: one content base for all digital channels`;
        case "metaDescription":
            return "Websites, apps, and shops from one structured content base. See how Example Inc. keeps your content consistent everywhere.";
        case "socialDescription":
            return "One structured content base for websites, apps, portals, and AI. Find out how it works.";
    }
}

function lengthState(length: number, max: number) {
    return length > max ? "warning" : "default";
}

function structuredDataError(value: string) {
    if (value.trim() === "") {
        return undefined;
    }
    try {
        JSON.parse(value);
        return undefined;
    } catch (error) {
        return `Not valid JSON: ${(error as Error).message}`;
    }
}

/** Whether something in the form stops the page from being saved. */
export function hasSeoErrors(form: SeoForm) {
    return structuredDataError(form.structuredData) != null;
}

function structuredDataExample(page: SitePage, form: SeoForm) {
    return JSON.stringify(
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: form.metaTitle || page.label,
            description: form.metaDescription,
            url: pageUrl(page).href,
        },
        null,
        2,
    );
}

/** Fills the field with a text written from the page's content. */
function SuggestButton({ onSuggest }: { onSuggest: () => void }) {
    return (
        <Tooltip content="Suggest from the page’s content">
            <IconButton variant="text" color="secondary" size="small" aria-label="Suggest from the page’s content" onClick={onSuggest}>
                <Icon name="spark" />
            </IconButton>
        </Tooltip>
    );
}

/**
 * The page's SEO, grouped by where it shows: search results, shared links, the sitemap, the page's other addresses, and the structured
 * data. Empty texts fall back to the ones above them, as the placeholders show, so a page needs only what differs.
 */
export function PageSeoFields({
    page,
    pageImage,
    form,
    onChange,
}: {
    page: SitePage;
    /** The page's first image, which shared links show while the field for their image is empty. */
    pageImage: Asset | null;
    form: SeoForm;
    onChange: (form: SeoForm) => void;
}) {
    const [isAssetDialogOpen, setIsAssetDialogOpen] = useState(false);
    const set = <Key extends keyof SeoForm>(key: Key, value: SeoForm[Key]) => onChange({ ...form, [key]: value });
    const { href, host, pathname } = pageUrl(page);
    const shownTitle = form.metaTitle || page.label;
    const socialTitle = form.socialTitle || shownTitle;
    const socialDescription = form.socialDescription || form.metaDescription;
    const jsonError = structuredDataError(form.structuredData);
    const socialImage = form.socialImage ?? pageImage;
    const changeLink = (id: string, change: Partial<AlternateLink>) =>
        set(
            "alternateLinks",
            form.alternateLinks.map((link) => (link.id === id ? { ...link, ...change } : link)),
        );

    // An empty field is translated from the text it falls back to
    const shownTexts = { metaTitle: shownTitle, metaDescription: form.metaDescription, socialTitle, socialDescription };
    const textActions = (key: keyof typeof shownTexts) => (
        <span className={styles.seoFieldActions}>
            <SuggestButton onSuggest={() => set(key, suggestionFor(page, key))} />
            <FieldActions
                translate={shownTexts[key] !== ""}
                onTranslateSuggest={() => translateToGerman(shownTexts[key])}
                onTranslateAccept={(translation) => set(key, translation)}
            />
        </span>
    );

    return (
        <div className={styles.seoSections}>
            <Section title="Search results" description="How the page appears on Google and other search engines." gap="fields">
                <Field
                    label="Title"
                    actions={textActions("metaTitle")}
                    counter={`${form.metaTitle.length} / ${titleLength}`}
                    state={lengthState(form.metaTitle.length, titleLength)}
                    validationMessage={form.metaTitle.length > titleLength ? "Search engines cut longer titles off." : undefined}
                >
                    <Input
                        name="metaTitle"
                        value={form.metaTitle}
                        placeholder={page.label}
                        onChange={(event) => set("metaTitle", event.target.value)}
                    />
                </Field>
                <Field
                    label="Description"
                    actions={textActions("metaDescription")}
                    counter={`${form.metaDescription.length} / ${descriptionLength}`}
                    state={lengthState(form.metaDescription.length, descriptionLength)}
                    validationMessage={form.metaDescription.length > descriptionLength ? "Search engines cut longer descriptions off." : undefined}
                >
                    <Textarea
                        name="metaDescription"
                        rows={3}
                        autoResize
                        value={form.metaDescription}
                        placeholder="What the page offers, in a sentence or two"
                        onChange={(event) => set("metaDescription", event.target.value)}
                    />
                </Field>
                <div className={styles.searchResult} aria-label="Search result preview">
                    <span className={styles.searchResultUrl}>
                        {host}
                        {pathname === "/" ? "" : ` › ${pathname.slice(1).split("/").join(" › ")}`}
                    </span>
                    <span className={styles.searchResultTitle}>{shownTitle}</span>
                    <span className={styles.searchResultDescription}>{form.metaDescription || "Search engines pick a text from the page."}</span>
                </div>
            </Section>

            <Section title="Shared links" description="How a link to the page looks in social media and messengers (Open Graph)." gap="fields">
                <Field label="Title" actions={textActions("socialTitle")} description="Empty: the title for search results.">
                    <Input
                        name="socialTitle"
                        value={form.socialTitle}
                        placeholder={shownTitle}
                        onChange={(event) => set("socialTitle", event.target.value)}
                    />
                </Field>
                <Field label="Description" actions={textActions("socialDescription")} description="Empty: the description for search results.">
                    <Textarea
                        name="socialDescription"
                        rows={2}
                        autoResize
                        value={form.socialDescription}
                        placeholder={form.metaDescription}
                        onChange={(event) => set("socialDescription", event.target.value)}
                    />
                </Field>
                <Field label="Image" description="1200 × 630 px works everywhere.">
                    <Picker<Asset>
                        value={form.socialImage}
                        renderValue={(asset) => asset.name}
                        icon={<Icon name="image" />}
                        placeholder={pageImage != null ? `${pageImage.name} · the page’s first image` : "No image"}
                        onOpen={() => setIsAssetDialogOpen(true)}
                        onClear={() => set("socialImage", null)}
                    />
                </Field>
                <div className={styles.socialCard} aria-label="Shared link preview">
                    <div className={styles.socialCardImage}>
                        {socialImage?.src != null ? <img src={socialImage.src} alt="" /> : <Icon name="image" />}
                    </div>
                    <div className={styles.socialCardText}>
                        <span className={styles.socialCardDomain}>{host}</span>
                        <strong>{socialTitle}</strong>
                        <span>{socialDescription}</span>
                    </div>
                </div>
            </Section>

            <Section title="Sitemap" description="Helps search engines find the page and know how often to come back." gap="fields">
                <Switch
                    checked={form.isInSitemap}
                    onChange={(checked) => set("isInSitemap", checked)}
                    description={
                        form.isInSitemap ? "Listed in sitemap.xml." : "Left out of sitemap.xml; search engines can still find it through links."
                    }
                >
                    In the sitemap
                </Switch>
                {form.isInSitemap && (
                    <div className={styles.seoColumns}>
                        <Field label="Priority" description="Compared to the site’s other pages.">
                            <Select
                                name="priority"
                                value={form.priority}
                                onChange={(value) => set("priority", value ?? "0.5")}
                                options={priorities}
                            />
                        </Field>
                        <Field label="Changes">
                            <Select
                                name="changeFrequency"
                                value={form.changeFrequency}
                                onChange={(value) => set("changeFrequency", value ?? "weekly")}
                                options={changeFrequencies}
                            />
                        </Field>
                    </div>
                )}
            </Section>

            <Section title="Addresses" description="Where search engines find the original and the other languages of this content." gap="fields">
                <Field label="Canonical URL" description="Only for content that is mainly published at another address. Empty: this page.">
                    <Input
                        name="canonicalUrl"
                        type="url"
                        value={form.canonicalUrl}
                        placeholder={href}
                        onChange={(event) => set("canonicalUrl", event.target.value)}
                    />
                </Field>
                <Field
                    label="Other languages"
                    layout="group"
                    description="The page’s versions in this site’s other languages are added on their own. Add versions on other sites here."
                >
                    <div className={styles.alternateLinks}>
                        {form.alternateLinks.map((link) => (
                            <div key={link.id} className={styles.alternateLink}>
                                <Field label="Language">
                                    <Select
                                        name={`alternateLanguage-${link.id}`}
                                        value={link.language}
                                        onChange={(language) => changeLink(link.id, { language: language ?? "en" })}
                                        options={languages}
                                    />
                                </Field>
                                <Field label="URL">
                                    <Input
                                        name={`alternateUrl-${link.id}`}
                                        type="url"
                                        placeholder="https://"
                                        value={link.url}
                                        onChange={(event) => changeLink(link.id, { url: event.target.value })}
                                    />
                                </Field>
                                <Tooltip content="Remove">
                                    <IconButton
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        aria-label="Remove"
                                        onClick={() =>
                                            set(
                                                "alternateLinks",
                                                form.alternateLinks.filter((other) => other.id !== link.id),
                                            )
                                        }
                                    >
                                        <Icon name="trash" />
                                    </IconButton>
                                </Tooltip>
                            </div>
                        ))}
                        <Button
                            variant="text"
                            color="primary"
                            size="small"
                            startIcon={<Icon name="plus" />}
                            onClick={() => set("alternateLinks", [...form.alternateLinks, { id: crypto.randomUUID(), language: "en", url: "" }])}
                        >
                            Add language version
                        </Button>
                    </div>
                </Field>
            </Section>

            <Section
                title="Structured data"
                description="JSON-LD for rich results, e.g. ratings, events, or FAQs."
                gap="fields"
                actions={
                    form.structuredData === "" && (
                        <Button
                            variant="text"
                            color="primary"
                            size="small"
                            startIcon={<Icon name="code" />}
                            onClick={() => set("structuredData", structuredDataExample(page, form))}
                        >
                            Start from the page
                        </Button>
                    )
                }
            >
                <Field label="JSON-LD" className={styles.codeTextarea} state={jsonError != null ? "error" : "default"} validationMessage={jsonError}>
                    <Textarea
                        name="structuredData"
                        rows={4}
                        autoResize
                        maxRows={16}
                        value={form.structuredData}
                        placeholder='{ "@context": "https://schema.org", … }'
                        onChange={(event) => set("structuredData", event.target.value)}
                    />
                </Field>
            </Section>

            {isAssetDialogOpen && (
                <AssetDialog
                    open={isAssetDialogOpen}
                    onOpenChange={setIsAssetDialogOpen}
                    value={form.socialImage}
                    onChange={(asset) => set("socialImage", asset)}
                />
            )}
        </div>
    );
}
