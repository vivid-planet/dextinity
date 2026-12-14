import { type ReactNode, useState } from "react";

import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import type { BlockPickerCategory, BlockPickerItem } from "../../../components/blockPicker/BlockPicker";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { Picker } from "../../../components/picker/Picker";
import { Textarea } from "../../../components/textarea/Textarea";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { AssetDialog } from "./AssetDialog";
import { type Asset, assets } from "./cmsData";
import styles from "./cmsPrototype.module.scss";

export type PageBlockType = "stage" | "text" | "teasers" | "cta";

export interface Teaser {
    id: string;
    title: string;
    visible: boolean;
}

export interface PageBlock {
    id: string;
    type: PageBlockType;
    visible: boolean;
    /** The heading, or the button label of a call to action. */
    title: string;
    /** The body text, or the link of a call to action. */
    text: string;
    imageId: string | null;
    teasers: Teaser[];
}

type PageBlockContent = Pick<PageBlock, "title" | "text" | "imageId" | "teasers">;

export const blockCategories: BlockPickerCategory[] = [
    { value: "text", label: "Text" },
    { value: "media", label: "Media" },
    { value: "teasers", label: "Teasers" },
    { value: "actions", label: "Actions" },
];

export const blockTypes: Record<PageBlockType, Omit<BlockPickerItem, "value"> & { label: string; create: () => PageBlockContent }> = {
    stage: {
        label: "Stage",
        description: "Large picture with title at the top of a page",
        icon: <Icon name="image" />,
        category: "media",
        keywords: ["hero"],
        create: () => ({ title: "", text: "", imageId: null, teasers: [] }),
    },
    text: {
        label: "Text",
        description: "A heading with paragraphs",
        icon: <Icon name="paragraph" />,
        category: "text",
        create: () => ({ title: "", text: "", imageId: null, teasers: [] }),
    },
    teasers: {
        label: "Teaser list",
        description: "Teasers side by side, linking to other pages",
        icon: <Icon name="columns-3" />,
        category: "teasers",
        create: () => ({ title: "", text: "", imageId: null, teasers: [{ id: crypto.randomUUID(), title: "", visible: true }] }),
    },
    cta: {
        label: "Call to action",
        description: "A button that leads to the next step",
        icon: <Icon name="arrow-right" />,
        category: "actions",
        keywords: ["button", "link"],
        create: () => ({ title: "", text: "", imageId: null, teasers: [] }),
    },
};

export const blockPickerItems: BlockPickerItem[] = (Object.keys(blockTypes) as PageBlockType[]).map((type) => {
    const { create: _create, ...item } = blockTypes[type];
    return { value: type, ...item };
});

export function isPageBlockType(value: string): value is PageBlockType {
    return Object.hasOwn(blockTypes, value);
}

export function createBlock(type: PageBlockType): PageBlock {
    return { id: crypto.randomUUID(), type, visible: true, ...blockTypes[type].create() };
}

export function duplicateBlock(block: PageBlock): PageBlock {
    return {
        ...block,
        id: crypto.randomUUID(),
        teasers: block.teasers.map((teaser) => ({ ...teaser, id: crypto.randomUUID() })),
    };
}

export function findImage(imageId: string | null) {
    return assets.find((asset) => asset.id === imageId && asset.type === "image") ?? null;
}

export function blockTitle(block: PageBlock) {
    return block.title.trim() !== "" ? block.title : `Untitled ${blockTypes[block.type].label.toLowerCase()}`;
}

export function blockSummary(block: PageBlock) {
    const label = blockTypes[block.type].label;
    switch (block.type) {
        case "stage":
            return [label, findImage(block.imageId)?.name ?? "No image"].join(" · ");
        case "teasers":
            return `${label} · ${block.teasers.length === 1 ? "1 teaser" : `${block.teasers.length} teasers`}`;
        case "cta":
            return block.text.trim() !== "" ? `${label} · ${block.text}` : label;
        case "text":
            return label;
    }
}

export interface PageBlockErrors {
    title?: string;
    text?: string;
    image?: string;
    teasers?: string;
    /** By teaser ID. */
    teaserTitles: Record<string, string>;
}

const linkPattern = /^(\/|https?:\/\/)\S*$/;

export function getBlockErrors(block: PageBlock): PageBlockErrors {
    const errors: PageBlockErrors = { teaserTitles: {} };
    const isEmpty = (value: string) => value.trim() === "";
    if (block.type === "cta") {
        if (isEmpty(block.title)) {
            errors.title = "Enter a button label";
        }
        if (isEmpty(block.text)) {
            errors.text = "Enter where the button leads";
        } else if (!linkPattern.test(block.text.trim())) {
            errors.text = "Enter a path like /contact or a URL starting with https://";
        }
        return errors;
    }
    if (isEmpty(block.title)) {
        errors.title = "Enter a heading";
    }
    if (block.type === "text" && isEmpty(block.text)) {
        errors.text = "Enter a text";
    }
    if (block.type === "stage" && findImage(block.imageId) == null) {
        errors.image = "Choose an image";
    }
    if (block.type === "teasers") {
        const visibleTeasers = block.teasers.filter((teaser) => teaser.visible);
        if (visibleTeasers.length === 0) {
            errors.teasers = "Add at least one visible teaser";
        }
        for (const teaser of visibleTeasers) {
            if (isEmpty(teaser.title)) {
                errors.teaserTitles[teaser.id] = "Enter a title";
            }
        }
    }
    return errors;
}

/** The first error of the block, for the marker's tooltip, or `undefined` for a valid block. */
export function firstBlockError({ teaserTitles, ...errors }: PageBlockErrors) {
    const fieldError = Object.values(errors).find((error) => error != null);
    if (fieldError != null) {
        return fieldError;
    }
    const teaserErrorCount = Object.keys(teaserTitles).length;
    if (teaserErrorCount > 0) {
        return teaserErrorCount === 1 ? "A teaser has no title" : `${teaserErrorCount} teasers have no title`;
    }
    return undefined;
}

function fieldState(error: string | undefined, showErrors: boolean) {
    return showErrors && error != null ? "error" : "default";
}

interface BlockFieldsProps {
    block: PageBlock;
    onChange: (block: PageBlock) => void;
    errors: PageBlockErrors;
    /** Errors show only after a save attempt, so a new block isn't flagged before the user has filled it in. */
    showErrors: boolean;
}

function TitleField({ block, onChange, errors, showErrors, label = "Heading" }: BlockFieldsProps & { label?: string }) {
    return (
        <Field label={label} required state={fieldState(errors.title, showErrors)} validationMessage={errors.title}>
            <Input name={`${block.id}-title`} value={block.title} onChange={(event) => onChange({ ...block, title: event.target.value })} />
        </Field>
    );
}

function TextField({ block, onChange, errors, showErrors, required }: BlockFieldsProps & { required?: boolean }) {
    return (
        <Field label="Text" required={required} state={fieldState(errors.text, showErrors)} validationMessage={errors.text}>
            <Textarea name={`${block.id}-text`} rows={3} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
        </Field>
    );
}

function StageFields(props: BlockFieldsProps) {
    const { block, onChange, errors, showErrors } = props;
    const [isAssetDialogOpen, setIsAssetDialogOpen] = useState(false);
    const image = findImage(block.imageId);
    return (
        <>
            <TitleField {...props} />
            <TextField {...props} />
            <Field label="Image" required state={fieldState(errors.image, showErrors)} validationMessage={errors.image}>
                <Picker<Asset>
                    value={image}
                    renderValue={(asset) => asset.name}
                    icon={<Icon name="image" />}
                    placeholder="No image"
                    onOpen={() => setIsAssetDialogOpen(true)}
                    onClear={() => onChange({ ...block, imageId: null })}
                />
            </Field>
            {isAssetDialogOpen && (
                <AssetDialog
                    open={isAssetDialogOpen}
                    onOpenChange={setIsAssetDialogOpen}
                    value={image}
                    onChange={(asset) => onChange({ ...block, imageId: asset.id })}
                />
            )}
        </>
    );
}

function moveItem<Item>(items: Item[], fromIndex: number, toIndex: number) {
    const next = [...items];
    const [item] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, item);
    return next;
}

function TeaserFields(props: BlockFieldsProps) {
    const { block, onChange, errors, showErrors } = props;
    const [expandedTeaserId, setExpandedTeaserId] = useState<string | null>(null);
    const changeTeasers = (teasers: Teaser[]) => onChange({ ...block, teasers });
    const changeTeaser = (id: string, change: Partial<Teaser>) =>
        changeTeasers(block.teasers.map((teaser) => (teaser.id === id ? { ...teaser, ...change } : teaser)));

    return (
        <>
            <TitleField {...props} />
            <Field label="Teasers" layout="group" state={fieldState(errors.teasers, showErrors)} validationMessage={errors.teasers}>
                <BlockList
                    aria-label={`Teasers of ${blockTitle(block)}`}
                    labels={{ add: "Add teaser", insert: "Insert teaser here" }}
                    onReorder={(fromIndex, toIndex) => changeTeasers(moveItem(block.teasers, fromIndex, toIndex))}
                    onAdd={(index) => {
                        const teaser: Teaser = { id: crypto.randomUUID(), title: "", visible: true };
                        changeTeasers([...block.teasers.slice(0, index), teaser, ...block.teasers.slice(index)]);
                        setExpandedTeaserId(teaser.id);
                    }}
                >
                    {block.teasers.map((teaser) => {
                        const titleError = teaser.visible ? errors.teaserTitles[teaser.id] : undefined;
                        return (
                            <Block
                                key={teaser.id}
                                title={teaser.title.trim() !== "" ? teaser.title : "Untitled teaser"}
                                summary="Teaser"
                                icon={<Icon name="file" />}
                                visible={teaser.visible}
                                onVisibleChange={(visible) => changeTeaser(teaser.id, { visible })}
                                expanded={expandedTeaserId === teaser.id}
                                onExpandedChange={(expanded) => setExpandedTeaserId(expanded ? teaser.id : null)}
                                invalid={showErrors && titleError != null}
                                invalidReason={titleError}
                                actions={
                                    <Tooltip content="Delete teaser">
                                        <IconButton
                                            variant="text"
                                            color="secondary"
                                            size="small"
                                            aria-label="Delete teaser"
                                            onClick={() => changeTeasers(block.teasers.filter(({ id }) => id !== teaser.id))}
                                        >
                                            <Icon name="trash" />
                                        </IconButton>
                                    </Tooltip>
                                }
                            >
                                <Field label="Title" required state={fieldState(titleError, showErrors)} validationMessage={titleError}>
                                    <Input
                                        name={`${teaser.id}-title`}
                                        value={teaser.title}
                                        onChange={(event) => changeTeaser(teaser.id, { title: event.target.value })}
                                    />
                                </Field>
                            </Block>
                        );
                    })}
                </BlockList>
            </Field>
        </>
    );
}

function CtaFields(props: BlockFieldsProps) {
    const { block, onChange, errors, showErrors } = props;
    return (
        <>
            <TitleField {...props} label="Button label" />
            <Field
                label="Link"
                required
                description="A path on this site or a URL"
                state={fieldState(errors.text, showErrors)}
                validationMessage={errors.text}
            >
                <Input name={`${block.id}-text`} value={block.text} onChange={(event) => onChange({ ...block, text: event.target.value })} />
            </Field>
        </>
    );
}

function TextBlockFields(props: BlockFieldsProps) {
    return (
        <>
            <TitleField {...props} />
            <TextField {...props} required />
        </>
    );
}

const fieldsByType: Record<PageBlockType, (props: BlockFieldsProps) => ReactNode> = {
    stage: StageFields,
    text: TextBlockFields,
    teasers: TeaserFields,
    cta: CtaFields,
};

export function PageBlockFields(props: BlockFieldsProps) {
    const Fields = fieldsByType[props.block.type];
    return (
        <div className={styles.blockFields}>
            <Fields {...props} />
        </div>
    );
}
