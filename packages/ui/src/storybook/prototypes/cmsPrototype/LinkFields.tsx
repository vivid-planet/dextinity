import { createContext, useContext, useState } from "react";

import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { Input } from "../../../components/input/Input";
import { NumberInput } from "../../../components/numberInput/NumberInput";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { Switch } from "../../../components/switch/Switch";
import { findFile } from "./blockAssets";
import { flattenPages, type SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsSite } from "./CmsSiteContext";
import { activeLinkType, completeLink, linkKeys, linkTitleKey, type LinkType, linkTypes, validateLink } from "./linkBlock";
import { AssetPicker } from "./MediaBlockFields";
import { initialPageBlocks, isAnchorNameTaken, pageAnchors, type PageBlock } from "./pageBlocks";
import { PagePicker } from "./PagePicker";

/** The page being edited, whose anchors are those of its current, unsaved blocks. */
export const LinkingPageContext = createContext<{ page: SitePage; blocks: PageBlock[] } | null>(null);

/** Tells that a link to the name may lead to another place on the page. */
export function useAnchorNameNote(blockId: string, name: string) {
    const linkingPage = useContext(LinkingPageContext);
    return linkingPage != null && isAnchorNameTaken(linkingPage.blocks, blockId, name)
        ? "Another place on this page has this name, too. Links lead to the first one."
        : undefined;
}

const targets: Record<LinkType, { label: string; icon: IconName }> = {
    internal: { label: "Page", icon: "sitemap" },
    external: { label: "URL", icon: "globe" },
    damFileDownload: { label: "File", icon: "file" },
    email: { label: "Email", icon: "mail" },
    phone: { label: "Phone", icon: "phone-call" },
};

const topOfPage = "";

interface LinkFieldsProps {
    /** Unique among the links on the screen. */
    id: string;
    fields: Record<string, string>;
    showErrors?: boolean;
    /** The link leads to a URL and nothing else, so there is no type to choose. */
    isExternal?: boolean;
    onChange: (fields: Record<string, string>) => void;
}

function InternalLinkFields({ id, fields, onChange }: LinkFieldsProps) {
    const { pages } = useCmsSite();
    const linkingPage = useContext(LinkingPageContext);
    const allPages = flattenPages(pages);
    const pageId = fields[linkKeys.targetPage];
    const page = allPages.find((candidate) => candidate.id === pageId);
    const isLinkingPage = page != null && page.id === linkingPage?.page.id;
    const anchor = fields[linkKeys.targetPageAnchor];
    // The other pages have the sample's blocks, as their changes aren't kept in the prototype
    const anchors = page == null || page.type === "link" ? [] : pageAnchors(isLinkingPage ? linkingPage.blocks : initialPageBlocks(page.label));
    const isAnchorMissing = anchor !== "" && !anchors.some(({ value }) => value === anchor);
    const isUnpublished = page != null && page.status !== "published";
    const offset = fields[linkKeys.anchorOffset];
    return (
        <>
            <Field
                label="Page"
                controlId={`${id}-page`}
                state={isUnpublished ? "warning" : "default"}
                validationMessage={isUnpublished ? "This page isn’t published, so the link leads nowhere until it is." : undefined}
            >
                <PagePicker
                    pages={pages}
                    value={page}
                    linkingPageId={linkingPage?.page.id}
                    onChange={(targetPage) =>
                        // The anchors belong to the page
                        onChange({
                            ...fields,
                            [linkKeys.targetPage]: targetPage,
                            [linkKeys.targetPageAnchor]: "",
                            [linkKeys.anchorOffset]: "",
                        })
                    }
                />
            </Field>
            {page != null && (
                <Field
                    label="Anchor"
                    state={isAnchorMissing ? "warning" : "default"}
                    description={
                        anchors.length > 0
                            ? "Jumps to this place on the page: a content group or an anchor block."
                            : "This page has no content groups or anchor blocks to jump to."
                    }
                    validationMessage={
                        isAnchorMissing ? "This anchor isn’t on the page anymore, so the link leads to the top of the page." : undefined
                    }
                >
                    <Select
                        name={`${id}-anchor`}
                        value={isAnchorMissing ? null : anchor}
                        placeholder="Choose an anchor"
                        disabled={anchors.length === 0 && !isAnchorMissing}
                        onChange={(next) =>
                            onChange({
                                ...fields,
                                [linkKeys.targetPageAnchor]: next ?? topOfPage,
                                ...(next == null || next === topOfPage ? { [linkKeys.anchorOffset]: "" } : {}),
                            })
                        }
                        options={[
                            { value: topOfPage, label: "No anchor · top of the page", icon: <Icon name="arrow-up" /> },
                            ...anchors.map(({ value, label, type }) => ({
                                value,
                                label,
                                group: type === "contentGroup" ? "Content groups" : "Anchor blocks",
                                icon: <Icon name={type === "contentGroup" ? "blocks" : "link"} />,
                            })),
                        ]}
                    />
                </Field>
            )}
            {anchor !== "" && !isAnchorMissing && (
                <Field
                    label="Anchor offset"
                    suffix="px"
                    description="Space above the anchor. Empty, it’s the height of the header, so the header covers nothing. Only for clicks on this link."
                >
                    <NumberInput
                        name={`${id}-offset`}
                        min={0}
                        max={400}
                        step={4}
                        placeholder="Header height"
                        value={offset === "" ? null : Number(offset)}
                        onChange={(next) => onChange({ ...fields, [linkKeys.anchorOffset]: next == null ? "" : String(next) })}
                    />
                </Field>
            )}
        </>
    );
}

function TypedTargetField({
    id,
    fields,
    showErrors = false,
    onChange,
    fieldKey,
    label,
    description,
    inputMode,
}: LinkFieldsProps & {
    fieldKey: string;
    label: string;
    description?: string;
    inputMode: "url" | "email" | "tel";
}) {
    // A target being typed isn't wrong yet
    const [isLeft, setIsLeft] = useState(false);
    const error = showErrors || isLeft ? validateLink(fields)[fieldKey] : undefined;
    return (
        <Field label={label} description={description} state={error != null ? "error" : "default"} validationMessage={error}>
            <Input
                name={`${id}-${fieldKey}`}
                inputMode={inputMode}
                autoComplete="off"
                value={fields[fieldKey]}
                onChange={(event) => onChange({ ...fields, [fieldKey]: event.target.value })}
                onBlur={() => {
                    setIsLeft(true);
                    const completed = completeLink(fields);
                    if (completed[fieldKey] !== fields[fieldKey]) {
                        onChange(completed);
                    }
                }}
            />
        </Field>
    );
}

/** Where a link leads: a page, a URL, a file, an email address, or a phone number. Each target keeps its fields while another one is shown. */
export function LinkFields(props: LinkFieldsProps) {
    const { id, fields, isExternal = false, onChange } = props;
    const type = activeLinkType(fields);
    const file = findFile(fields[linkKeys.file]);
    return (
        <>
            {!isExternal && (
                <Field label="Link to" layout="group">
                    <SegmentedControl
                        aria-label="Link to"
                        overflow="wrap"
                        className={styles.stackedChoice}
                        slotProps={{ group: { className: styles.stackedOptions }, option: { className: styles.stackedOption } }}
                        value={type}
                        onChange={(activeType) => onChange({ ...fields, activeType })}
                        options={linkTypes.map((value) => ({ value, label: targets[value].label, icon: <Icon name={targets[value].icon} /> }))}
                    />
                </Field>
            )}
            {type === "internal" && <InternalLinkFields {...props} />}
            {type === "external" && (
                <>
                    <TypedTargetField {...props} key={type} fieldKey={linkKeys.targetUrl} label="URL" inputMode="url" />
                    <Switch
                        name={`${id}-newWindow`}
                        checked={fields[linkKeys.openInNewWindow] === "true"}
                        onChange={(isOn) => onChange({ ...fields, [linkKeys.openInNewWindow]: isOn ? "true" : "" })}
                    >
                        Open in a new window
                    </Switch>
                    <Switch
                        name={`${id}-noFollow`}
                        description="Tells search engines not to follow the link, e.g. a sponsored one."
                        checked={fields[linkKeys.noFollow] === "true"}
                        onChange={(isOn) => onChange({ ...fields, [linkKeys.noFollow]: isOn ? "true" : "" })}
                    >
                        No follow
                    </Switch>
                </>
            )}
            {type === "damFileDownload" && (
                <>
                    <Field label="File" controlId={`${id}-file`} description={file != null ? file.size : undefined}>
                        <AssetPicker
                            kind="file"
                            value={file}
                            placeholder="No file"
                            onChange={(fileId) => onChange({ ...fields, [linkKeys.file]: fileId })}
                        />
                    </Field>
                    <Field label="A click" layout="group">
                        <SegmentedControl
                            aria-label="A click"
                            value={fields[linkKeys.openFileType] === "NewTab" ? "NewTab" : "Download"}
                            onChange={(openFileType) => onChange({ ...fields, [linkKeys.openFileType]: openFileType })}
                            options={[
                                { value: "Download", label: "Downloads the file" },
                                { value: "NewTab", label: "Opens it" },
                            ]}
                        />
                    </Field>
                </>
            )}
            {type === "email" && <TypedTargetField {...props} key={type} fieldKey={linkKeys.email} label="Email address" inputMode="email" />}
            {type === "phone" && (
                <TypedTargetField
                    {...props}
                    key={type}
                    fieldKey={linkKeys.phone}
                    label="Phone number"
                    description="With the country code, e.g. +43 1 234567"
                    inputMode="tel"
                />
            )}
            <Field label="Title" description="Optional: a tooltip that says more than the link’s text.">
                <Input
                    name={`${id}-title`}
                    autoComplete="off"
                    value={fields[linkTitleKey] ?? ""}
                    onChange={(event) => onChange({ ...fields, [linkTitleKey]: event.target.value })}
                />
            </Field>
        </>
    );
}
