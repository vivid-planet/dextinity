import { type CSSProperties, type ReactNode, type RefObject, useState } from "react";

import { Block } from "../../blockList/Block";
import { BlockList } from "../../blockList/BlockList";
import { BlockListHeader } from "../../blockList/BlockListHeader";
import { BlockPicker, type BlockPickerItem } from "../../blockPicker/BlockPicker";
import { BulkActionBar, type BulkActionBarAction } from "../../bulkActionBar/BulkActionBar";
import { DevicePreview, type DevicePreviewDevice } from "../../devicePreview/DevicePreview";
import { Drawer } from "../../drawer/Drawer";
import { Field } from "../../field/Field";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Input } from "../../input/Input";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { MenuSeparator } from "../../menu/MenuSeparator";
import { NumberInput } from "../../numberInput/NumberInput";
import { Textarea } from "../../textarea/Textarea";
import { Tooltip } from "../../tooltip/Tooltip";
import styles from "./pageDetail.module.scss";

/** Sample data of the page detail's stories: the blocks of a page, with nested blocks in a teaser list. */
export interface SampleBlock {
    id: string;
    type: SampleBlockType;
    visible: boolean;
    fields: Record<string, string>;
    /** The nested blocks, for a block type with `childType`. */
    children?: SampleBlock[];
}

export type SampleBlockType = "stage" | "text" | "teasers" | "teaser" | "jobs" | "cta" | "space" | "anchor";

interface SampleBlockField {
    key: string;
    label: string;
    multiline?: boolean;
    /** The smallest value of a field for a whole number. */
    min?: number;
    required?: boolean;
    /** A unit after the input, e.g. px. */
    suffix?: string;
}

interface SampleBlockDefinition {
    label: string;
    icon: ReactNode;
    fields: SampleBlockField[];
    /** The type of the nested blocks. */
    childType?: SampleBlockType;
}

const blockTypes: Record<SampleBlockType, SampleBlockDefinition> = {
    stage: { label: "Stage", icon: <Icon name="image" />, fields: [{ key: "heading", label: "Heading", required: true }] },
    text: {
        label: "Text",
        icon: <Icon name="heading" />,
        fields: [
            { key: "heading", label: "Heading" },
            { key: "text", label: "Text", multiline: true },
        ],
    },
    teasers: { label: "Teaser list", icon: <Icon name="blocks" />, fields: [{ key: "heading", label: "Heading" }], childType: "teaser" },
    teaser: {
        label: "Teaser",
        icon: <Icon name="list" />,
        fields: [
            { key: "heading", label: "Heading", required: true },
            { key: "text", label: "Text", multiline: true },
        ],
    },
    jobs: { label: "Job list", icon: <Icon name="list" />, fields: [{ key: "heading", label: "Heading" }] },
    cta: {
        label: "Call to action",
        icon: <Icon name="arrow-right" />,
        fields: [
            { key: "label", label: "Button label", required: true },
            { key: "link", label: "Link", required: true },
        ],
    },
    space: {
        label: "Space",
        icon: <Icon name="move-vertical" />,
        fields: [{ key: "height", label: "Height", required: true, min: 1, suffix: "px" }],
    },
    anchor: {
        label: "Anchor",
        icon: <Icon name="link" />,
        fields: [{ key: "name", label: "Name", required: true }],
    },
};

const pageBlockTypes: SampleBlockType[] = ["stage", "text", "teasers", "jobs", "cta", "space", "anchor"];

export const initialPageBlocks: SampleBlock[] = [
    { id: "stage", type: "stage", visible: true, fields: { heading: "Work on software that lasts." } },
    {
        id: "intro",
        type: "text",
        visible: true,
        fields: {
            heading: "Why us",
            text: "We build digital products that stay in use for many years. We're looking for people who think things through.",
        },
    },
    { id: "space", type: "space", visible: true, fields: { height: "48" } },
    { id: "anchor", type: "anchor", visible: true, fields: { name: "benefits" } },
    {
        id: "benefits",
        type: "teasers",
        visible: true,
        fields: { heading: "What we offer" },
        children: [
            { id: "benefit-time", type: "teaser", visible: true, fields: { heading: "Flexible hours", text: "Work when it suits you best." } },
            {
                id: "benefit-learning",
                type: "teaser",
                visible: true,
                fields: { heading: "Learning budget", text: "Conferences, courses and books." },
            },
            { id: "benefit-remote", type: "teaser", visible: false, fields: { heading: "Remote days", text: "Two days a week from home." } },
        ],
    },
    { id: "jobs", type: "jobs", visible: true, fields: { heading: "Open positions" } },
    { id: "cta", type: "cta", visible: true, fields: { label: "Apply now", link: "" } },
];

const sampleSite = { name: "Example Inc.", navigation: ["Jobs", "Company", "Contact"], jobDetails: "Vienna · Full-time" };

const sampleJobs = ["Senior UX Designer", "Frontend Developer", "Product Owner CMS"];

export function blockTitle(block: SampleBlock) {
    if (block.type === "space") {
        return `Space · ${block.fields.height || "?"} px`;
    }
    if (block.type === "anchor") {
        return `#${block.fields.name || "anchor"}`;
    }
    return block.fields.heading || block.fields.label || blockTypes[block.type].label;
}

export function blockIcon(block: SampleBlock) {
    return blockTypes[block.type].icon;
}

export function blockTypeLabel(block: SampleBlock) {
    return blockTypes[block.type].label;
}

/** The text a search finds a block by: its title, its type, and its fields. */
export function blockSearchText(block: SampleBlock) {
    return [blockTitle(block), blockTypes[block.type].label, ...Object.values(block.fields)].join(" ").toLowerCase();
}

/** A block of the page with the blocks it is in, outermost first. */
export interface OutlineEntry {
    block: SampleBlock;
    ancestors: SampleBlock[];
}

/** Every block of the page in the order of the page, nested blocks after the block they are in. */
export function outline(blocks: SampleBlock[], ancestors: SampleBlock[] = []): OutlineEntry[] {
    return blocks.flatMap((block) => [{ block, ancestors }, ...outline(block.children ?? [], [...ancestors, block])]);
}

function blockSummary(block: SampleBlock) {
    if (block.children != null) {
        const hiddenCount = block.children.filter((child) => !child.visible).length;
        return [
            blockTypes[block.type].label,
            `${block.children.length} ${block.children.length === 1 ? "teaser" : "teasers"}`,
            ...(hiddenCount > 0 ? [`${hiddenCount} hidden inside`] : []),
        ].join(" · ");
    }
    return blockTypes[block.type].label;
}

/** The required fields left empty, e.g. the link of a call to action. */
export function blockError(block: SampleBlock) {
    const empty = blockTypes[block.type].fields.find((field) => field.required === true && (block.fields[field.key] ?? "").trim() === "");
    return empty != null ? `${empty.label} is required` : undefined;
}

export function flattenBlocks(blocks: SampleBlock[]): SampleBlock[] {
    return blocks.flatMap((block) => [block, ...flattenBlocks(block.children ?? [])]);
}

/** The block with the ID and the blocks it is in, outermost first. */
export function findPath(blocks: SampleBlock[], id: string): SampleBlock[] | undefined {
    for (const block of blocks) {
        if (block.id === id) {
            return [block];
        }
        const path = findPath(block.children ?? [], id);
        if (path != null) {
            return [block, ...path];
        }
    }
    return undefined;
}

/** Changes the list of blocks inside the block with `parentId`, or the page's own list for `null`. */
export function updateList(blocks: SampleBlock[], parentId: string | null, update: (list: SampleBlock[]) => SampleBlock[]): SampleBlock[] {
    if (parentId == null) {
        return update(blocks);
    }
    return blocks.map((block) =>
        block.id === parentId
            ? { ...block, children: update(block.children ?? []) }
            : { ...block, children: block.children != null ? updateList(block.children, parentId, update) : undefined },
    );
}

export function updateBlocks(blocks: SampleBlock[], ids: string[], update: (block: SampleBlock) => SampleBlock): SampleBlock[] {
    return blocks.map((block) => {
        const children = block.children != null ? updateBlocks(block.children, ids, update) : undefined;
        return ids.includes(block.id) ? update({ ...block, children }) : { ...block, children };
    });
}

let nextBlockNumber = 1;

export function createBlock(type: SampleBlockType): SampleBlock {
    const id = `${type}-${nextBlockNumber++}`;
    return { id, type, visible: true, fields: {}, children: blockTypes[type].childType != null ? [] : undefined };
}

function copyBlock(block: SampleBlock): SampleBlock {
    return { ...createBlock(block.type), visible: block.visible, fields: { ...block.fields }, children: block.children?.map(copyBlock) };
}

/** The actions of the blocks' lists and fields; the page detail applies them to the page's blocks. */
export interface BlockEditorActions {
    open: (id: string | null) => void;
    add: (parentId: string | null, index: number) => void;
    move: (parentId: string | null, fromIndex: number, toIndex: number) => void;
    duplicate: (parentId: string | null, ids: string[]) => void;
    remove: (parentId: string | null, ids: string[]) => void;
    setVisible: (ids: string[], visible: boolean) => void;
    changeField: (id: string, key: string, value: string) => void;
    hover: (id: string | null) => void;
}

export function moveBlock(list: SampleBlock[], fromIndex: number, toIndex: number) {
    const next = [...list];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

/** Copies of the blocks by the ID of the block they copy. */
export function copyBlocks(list: SampleBlock[], ids: string[]) {
    return new Map(list.filter((block) => ids.includes(block.id)).map((block) => [block.id, copyBlock(block)]));
}

export function insertCopies(list: SampleBlock[], copies: Map<string, SampleBlock>) {
    return list.flatMap((block) => {
        const copy = copies.get(block.id);
        return copy != null ? [block, copy] : [block];
    });
}

export function removeBlocks(list: SampleBlock[], ids: string[]) {
    return list.filter((block) => !ids.includes(block.id));
}

/** Puts removed blocks back behind the block they followed, and leaves every later change to the list as it is. */
export function restoreBlocks(list: SampleBlock[], previousList: SampleBlock[], ids: string[]) {
    const restored = [...list];
    previousList.forEach((block, previousIndex) => {
        if (!ids.includes(block.id) || restored.some(({ id }) => id === block.id)) {
            return;
        }
        const idsBefore = previousList.slice(0, previousIndex).map(({ id }) => id);
        restored.splice(restored.findLastIndex(({ id }) => idsBefore.includes(id)) + 1, 0, block);
    });
    return restored;
}

function BlockMenu({
    block,
    parentId,
    index,
    count,
    actions,
}: {
    block: SampleBlock;
    parentId: string | null;
    index: number;
    count: number;
    actions: BlockEditorActions;
}) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton variant="text" color="secondary" size="small" aria-label={`More actions for “${blockTitle(block)}”`}>
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => actions.open(block.id)} />
            <MenuItem
                label="Move up"
                icon={<Icon name="arrow-up" />}
                disabled={index === 0}
                onClick={() => actions.move(parentId, index, index - 1)}
            />
            <MenuItem
                label="Move down"
                icon={<Icon name="arrow-down" />}
                disabled={index === count - 1}
                onClick={() => actions.move(parentId, index, index + 1)}
            />
            <MenuSeparator />
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={() => actions.duplicate(parentId, [block.id])} />
            <MenuItem
                label={block.visible ? "Hide" : "Show"}
                icon={<Icon name={block.visible ? "eye-off" : "eye"} />}
                onClick={() => actions.setVisible([block.id], !block.visible)}
            />
            <MenuSeparator />
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={() => actions.remove(parentId, [block.id])} />
        </Menu>
    );
}

/**
 * The blocks of one level: the page's blocks, or the nested blocks of the open block. Checked blocks get the bulk actions; the checks
 * belong to the level and are cleared when it is left.
 */
export function BlockLevelList({
    parentId,
    blocks,
    label,
    noun,
    hoveredIds,
    showErrors,
    actions,
    tools,
}: {
    parentId: string | null;
    blocks: SampleBlock[];
    label: string;
    noun: string;
    hoveredIds: string[];
    showErrors: boolean;
    actions: BlockEditorActions;
    /** The tools of the list, e.g. to find a block, beside the checkbox while no block is checked. */
    tools?: ReactNode;
}) {
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const blockIds = blocks.map((block) => block.id);
    const selectedIds = checkedIds.filter((id) => blockIds.includes(id));
    const plural = (count: number) => `${count} ${count === 1 ? noun : `${noun}s`}`;
    const bulkActions: BulkActionBarAction[] = [
        { label: "Show", icon: <Icon name="eye" />, onClick: () => actions.setVisible(selectedIds, true) },
        { label: "Hide", icon: <Icon name="eye-off" />, onClick: () => actions.setVisible(selectedIds, false) },
        { label: "Duplicate", icon: <Icon name="duplicate" />, onClick: () => actions.duplicate(parentId, selectedIds) },
        {
            label: "Delete",
            icon: <Icon name="trash" />,
            color: "error",
            onClick: () => {
                actions.remove(parentId, selectedIds);
                setCheckedIds([]);
            },
        },
    ];
    return (
        <>
            <BlockList
                aria-label={label}
                labels={{ add: `Add ${noun}`, insert: `Insert ${noun} here` }}
                header={
                    <BlockListHeader
                        count={blocks.length}
                        selectedCount={selectedIds.length}
                        onSelectAllChange={(selected) => setCheckedIds(selected ? blockIds : [])}
                        labels={{ selectAll: `Select all ${noun}s`, count: plural }}
                        actions={selectedIds.length === 0 ? tools : undefined}
                    />
                }
                onReorder={(fromIndex, toIndex) => actions.move(parentId, fromIndex, toIndex)}
                onAdd={(index) => actions.add(parentId, index)}
            >
                {blocks.map((block, index) => {
                    const error = blockError(block);
                    return (
                        <Block
                            key={block.id}
                            data-block-id={block.id}
                            className={styles.blockRow}
                            data-hovered={hoveredIds.includes(block.id) ? "" : undefined}
                            onMouseEnter={() => actions.hover(block.id)}
                            onMouseLeave={() => actions.hover(null)}
                            title={blockTitle(block)}
                            summary={blockSummary(block)}
                            icon={blockTypes[block.type].icon}
                            data-hidden={block.visible ? undefined : ""}
                            onSelect={() => actions.open(block.id)}
                            visible={block.visible}
                            onVisibleChange={(visible) => actions.setVisible([block.id], visible)}
                            invalid={showErrors && error != null}
                            invalidReason={error}
                            checked={selectedIds.includes(block.id)}
                            onCheckedChange={(checked) =>
                                setCheckedIds((current) => (checked ? [...current, block.id] : current.filter((id) => id !== block.id)))
                            }
                            actions={<BlockMenu block={block} parentId={parentId} index={index} count={blocks.length} actions={actions} />}
                        />
                    );
                })}
            </BlockList>
            <BulkActionBar
                count={selectedIds.length}
                onClear={() => setCheckedIds([])}
                actions={bulkActions}
                labels={{ count: (count) => `${plural(count)} selected` }}
            />
        </>
    );
}

/** Where the open block is in its list: its parent, its index, and its neighbours. */
export interface BlockPlace {
    parentId: string | null;
    index: number;
    count: number;
    previousId?: string;
    nextId?: string;
}

function visibilityText(block: SampleBlock, isHiddenByParent: boolean) {
    if (isHiddenByParent) {
        return "Hidden by a block it is in";
    }
    return block.visible ? "Visible" : "Hidden, not live";
}

/**
 * The head of the open block: its type and visibility, then icon buttons to show or hide it, to go to the previous or the next block of
 * its list, and its menu at the end, where it is on the cards.
 */
function OpenBlockHead({
    block,
    place,
    isHiddenByParent,
    actions,
}: {
    block: SampleBlock;
    place: BlockPlace;
    isHiddenByParent: boolean;
    actions: BlockEditorActions;
}) {
    const previousId = place.previousId;
    const nextId = place.nextId;
    return (
        <div className={styles.openBlockHead}>
            <span className={styles.openBlockIcon}>{blockTypes[block.type].icon}</span>
            <span className={styles.openBlockName}>
                <strong>{blockTypes[block.type].label}</strong>
                <span className={styles.openBlockState} data-hidden={!block.visible || isHiddenByParent ? "" : undefined}>
                    {visibilityText(block, isHiddenByParent)}
                </span>
            </span>
            <span className={styles.openBlockActions}>
                <Tooltip content={block.visible ? "Hide · leave it out of the website" : "Show on the website"}>
                    <IconButton
                        variant="text"
                        color="secondary"
                        size="small"
                        aria-label="Hide"
                        aria-pressed={!block.visible}
                        onClick={() => actions.setVisible([block.id], !block.visible)}
                    >
                        <Icon name={block.visible ? "eye" : "eye-off"} />
                    </IconButton>
                </Tooltip>
                <span className={styles.siblingNavigation}>
                    <Tooltip content="Previous block">
                        <IconButton
                            variant="text"
                            color="secondary"
                            size="small"
                            aria-label="Previous block"
                            disabled={previousId == null}
                            onClick={() => previousId != null && actions.open(previousId)}
                        >
                            <Icon name="chevron-up" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip content="Next block">
                        <IconButton
                            variant="text"
                            color="secondary"
                            size="small"
                            aria-label="Next block"
                            disabled={nextId == null}
                            onClick={() => nextId != null && actions.open(nextId)}
                        >
                            <Icon name="chevron-down" />
                        </IconButton>
                    </Tooltip>
                </span>
                <BlockMenu block={block} parentId={place.parentId} index={place.index} count={place.count} actions={actions} />
            </span>
        </div>
    );
}

/** The open block: its head, its fields, then its nested blocks, if its type has any. */
export function BlockFields({
    rootRef,
    block,
    place,
    isHiddenByParent,
    hoveredIds,
    showErrors,
    actions,
}: {
    /** Takes the focus when the finder opens the block. */
    rootRef: RefObject<HTMLDivElement | null>;
    block: SampleBlock;
    place: BlockPlace;
    isHiddenByParent: boolean;
    hoveredIds: string[];
    showErrors: boolean;
    actions: BlockEditorActions;
}) {
    const definition = blockTypes[block.type];
    return (
        <div ref={rootRef} role="group" aria-label={blockTitle(block)} tabIndex={-1} className={styles.blockFields}>
            <OpenBlockHead block={block} place={place} isHiddenByParent={isHiddenByParent} actions={actions} />
            {definition.fields.map((field) => {
                const value = block.fields[field.key] ?? "";
                const isMissing = showErrors && field.required === true && value.trim() === "";
                const name = `${block.id}-${field.key}`;
                return (
                    <Field
                        key={field.key}
                        label={field.label}
                        required={field.required}
                        state={isMissing ? "error" : "default"}
                        validationMessage={isMissing ? `${field.label} is required` : undefined}
                        suffix={field.suffix}
                    >
                        {field.multiline === true ? (
                            <Textarea
                                name={name}
                                rows={4}
                                value={value}
                                onChange={(event) => actions.changeField(block.id, field.key, event.target.value)}
                            />
                        ) : field.min != null ? (
                            <NumberInput
                                name={name}
                                min={field.min}
                                decimals={0}
                                value={value === "" ? null : Number(value)}
                                onChange={(next) => actions.changeField(block.id, field.key, next?.toString() ?? "")}
                            />
                        ) : (
                            <Input name={name} value={value} onChange={(event) => actions.changeField(block.id, field.key, event.target.value)} />
                        )}
                    </Field>
                );
            })}
            {definition.childType != null && (
                <BlockLevelList
                    key={block.id}
                    parentId={block.id}
                    blocks={block.children ?? []}
                    label={`${blockTitle(block)}: ${blockTypes[definition.childType].label}s`}
                    noun={blockTypes[definition.childType].label.toLowerCase()}
                    hoveredIds={hoveredIds}
                    showErrors={showErrors}
                    actions={actions}
                />
            )}
        </div>
    );
}

/** Chooses the type of a new block in a drawer, opened from the add buttons of a block list. */
export function AddBlockDrawer({
    target,
    blocks,
    onClose,
    onSelect,
}: {
    target: { parentId: string | null; index: number } | null;
    blocks: SampleBlock[];
    onClose: () => void;
    onSelect: (type: SampleBlockType) => void;
}) {
    const [query, setQuery] = useState("");
    const parent = target?.parentId != null ? findPath(blocks, target.parentId)?.at(-1) : undefined;
    const types = parent != null ? [blockTypes[parent.type].childType ?? "text"] : pageBlockTypes;
    const items: BlockPickerItem[] = types.map((type) => ({ value: type, label: blockTypes[type].label, icon: blockTypes[type].icon }));
    const list = parent != null ? (parent.children ?? []) : blocks;
    const index = target?.index ?? 0;
    const hint =
        list.length === 0 || index >= list.length
            ? "Will be added at the end."
            : index === 0
              ? "Will be added at the top."
              : `Will be added after “${blockTitle(list[index - 1])}”.`;
    return (
        <Drawer
            open={target != null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                    setQuery("");
                }
            }}
            title="Add block"
        >
            <BlockPicker
                items={items}
                query={query}
                onQueryChange={setQuery}
                onSelect={(type) => {
                    onSelect(type as SampleBlockType);
                    setQuery("");
                }}
            >
                <p className={styles.hint}>{hint}</p>
            </BlockPicker>
        </Drawer>
    );
}

interface PagePreviewProps {
    blocks: SampleBlock[];
    url: string;
    openPathIds: string[];
    hoveredId: string | null;
    onSelect: (id: string) => void;
    onHover: (id: string | null) => void;
}

/**
 * The page as the website shows it, with the editor's marks: a click selects a block, the pointer highlights it here and in the editor.
 * Hidden blocks show faded, and spaces and anchors, which the website doesn't show, are highlighted. Two toggles take either out, to
 * judge the page as it looks live.
 */
export function PagePreview({ blocks, url, openPathIds, hoveredId, onSelect, onHover }: PagePreviewProps) {
    const [device, setDevice] = useState<DevicePreviewDevice>("responsive");
    const [showsOnlyVisible, setShowsOnlyVisible] = useState(false);
    const [showsHighlights, setShowsHighlights] = useState(true);
    const hiddenCount = flattenBlocks(blocks).filter((block) => !block.visible).length;

    function renderBlock(block: SampleBlock): ReactNode {
        if (showsOnlyVisible && !block.visible) {
            return null;
        }
        if (block.type === "anchor" && !showsHighlights) {
            return null;
        }
        return (
            <div
                key={block.id}
                className={styles.previewBlock}
                data-block-type={block.type}
                data-selected={openPathIds.at(-1) === block.id ? "" : undefined}
                data-hovered={hoveredId === block.id ? "" : undefined}
                data-hidden={block.visible ? undefined : ""}
                onClick={(event) => {
                    event.stopPropagation();
                    onSelect(block.id);
                }}
                onMouseOver={(event) => {
                    event.stopPropagation();
                    onHover(block.id);
                }}
            >
                <BlockContent block={block} renderBlock={renderBlock} />
            </div>
        );
    }

    return (
        <DevicePreview
            url={url}
            device={device}
            onDeviceChange={setDevice}
            actions={
                <>
                    <Tooltip
                        content={
                            showsOnlyVisible
                                ? "Show hidden blocks too"
                                : hiddenCount > 0
                                  ? `Show only visible blocks · ${hiddenCount} hidden`
                                  : "Show only visible blocks"
                        }
                    >
                        <IconButton
                            variant="text"
                            color="secondary"
                            size="small"
                            aria-label="Show only visible blocks"
                            aria-pressed={showsOnlyVisible}
                            onClick={() => setShowsOnlyVisible(!showsOnlyVisible)}
                        >
                            <Icon name={showsOnlyVisible ? "eye" : "eye-off"} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip content={showsHighlights ? "Hide spaces and anchors" : "Highlight spaces and anchors"}>
                        <IconButton
                            variant="text"
                            color="secondary"
                            size="small"
                            aria-label="Highlight spaces and anchors"
                            aria-pressed={showsHighlights}
                            onClick={() => setShowsHighlights(!showsHighlights)}
                        >
                            <Icon name={showsHighlights ? "invisible-item-show" : "invisible-item-hide"} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip content="Open in a new tab">
                        <IconButton variant="text" color="secondary" size="small" aria-label="Open in a new tab">
                            <Icon name="external-link" />
                        </IconButton>
                    </Tooltip>
                </>
            }
        >
            {/* Generic elements: in an app, the site renders in a frame, and its landmarks don't mix with the app's */}
            <div className={styles.site} data-highlights={showsHighlights ? "" : undefined} onMouseLeave={() => onHover(null)}>
                <div className={styles.siteHeader}>
                    <span className={styles.siteLogo}>{sampleSite.name}</span>
                    <div className={styles.siteNav}>
                        {sampleSite.navigation.map((item) => (
                            <span key={item}>{item}</span>
                        ))}
                    </div>
                </div>
                <div>{blocks.map(renderBlock)}</div>
            </div>
        </DevicePreview>
    );
}

function BlockContent({ block, renderBlock }: { block: SampleBlock; renderBlock: (block: SampleBlock) => ReactNode }) {
    const { heading, text, label } = block.fields;
    switch (block.type) {
        case "stage":
            return (
                <div className={styles.siteStage}>
                    <h1>{heading}</h1>
                </div>
            );
        case "text":
            return (
                <section className={styles.siteSection}>
                    <h2>{heading}</h2>
                    <p>{text}</p>
                </section>
            );
        case "teasers":
            return (
                <section className={styles.siteSection}>
                    <h2>{heading}</h2>
                    <div className={styles.siteTeasers}>{block.children?.map(renderBlock)}</div>
                </section>
            );
        case "teaser":
            return (
                <div className={styles.siteTeaser}>
                    <strong>{heading}</strong>
                    <span>{text}</span>
                </div>
            );
        case "jobs":
            return (
                <section className={styles.siteSection}>
                    <h2>{heading}</h2>
                    {sampleJobs.map((job) => (
                        <div key={job} className={styles.siteJob}>
                            <span>{job}</span>
                            <span>{sampleSite.jobDetails}</span>
                        </div>
                    ))}
                </section>
            );
        case "cta":
            return (
                <section className={styles.siteSection}>
                    <span className={styles.siteButton}>{label || "Button"}</span>
                </section>
            );
        case "space":
            return (
                <div className={styles.siteSpace} style={{ "--space": `${Number(block.fields.height) || 0}px` } as CSSProperties}>
                    <span className={styles.siteSpaceValue}>{`${block.fields.height || "?"} px`}</span>
                </div>
            );
        case "anchor":
            return <span className={styles.siteAnchor}>{`#${block.fields.name}`}</span>;
    }
}
