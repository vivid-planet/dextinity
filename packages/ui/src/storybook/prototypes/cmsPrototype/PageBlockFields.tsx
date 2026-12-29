import { createContext, type CSSProperties, Fragment, type KeyboardEvent, type ReactNode, useContext, useRef, useState } from "react";

import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { BlockListHeader } from "../../../components/blockList/BlockListHeader";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { matchesKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { Menu } from "../../../components/menu/Menu";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { NumberInput } from "../../../components/numberInput/NumberInput";
import { Section } from "../../../components/section/Section";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { Slider } from "../../../components/slider/Slider";
import { Switch } from "../../../components/switch/Switch";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { findImage, isPixelImage, isVectorImage, takeLibraryAsset } from "./blockAssets";
import { blockTypeDragFormat } from "./BlockGallery";
import { BlockSelectionActions } from "./BlockSelectionActions";
import styles from "./cmsPrototype.module.scss";
import { pickFields, prefixFields } from "./fieldPrefix";
import { hasStage } from "./heroBlock";
import { LinkFields, useAnchorNameNote } from "./LinkFields";
import { AssetDropArea, AssetPicker, MediaBlockFields } from "./MediaBlockFields";
import { CallToActionFields, ColumnsFields, ContentGroupFields, OverlayField } from "./OwnBlockFields";
import {
    blockError,
    type BlockFieldDefinition,
    blockLabel,
    type BlockListDefinition,
    blockSummary,
    blockThumbnail,
    blockTitle,
    blockTypes,
    countHidden,
    fixedSpaceHeight,
    getOwnErrors,
    isOnWebsite,
    type ListAddress,
    mediaItemType,
    missingContent,
    type PageBlock,
    type PageBlockType,
    type PreviewDevice,
    previewDevices,
    shownBlocks,
    spaceHeight,
    spacingScale,
    takesNewBlock,
} from "./pageBlocks";
import { RichTextField } from "./RichTextField";
import { TableBlockFields } from "./TableBlockFields";

/** What the block lists and fields change; the editor applies it to the page's blocks. */
export interface PageBlockActions {
    open: (id: string) => void;
    /** Asks for the type of the new block, e.g. in a drawer, which gives the focus back to the button that was clicked. */
    add: (address: ListAddress, index: number, list: BlockListDefinition, button: HTMLElement) => void;
    /** Adds the block or file dragged from the sidebar. */
    insertDragged: (address: ListAddress, index: number, list: BlockListDefinition) => void;
    /** Shows a file of the asset library in a media block. */
    replaceMedia: (id: string, asset: LibraryAsset) => void;
    /** Changes several fields of a block at once, with a toast to undo it. */
    changeFieldsUndoable: (id: string, fields: Record<string, string>, message: string) => void;
    reorder: (address: ListAddress, fromIndex: number, toIndex: number) => void;
    duplicate: (address: ListAddress, ids: string[]) => void;
    copy: (blocks: PageBlock[]) => void;
    /** Copies the blocks and removes them, to paste them somewhere else. */
    cut: (address: ListAddress, blocks: PageBlock[]) => void;
    paste: (address: ListAddress, index: number, list: BlockListDefinition) => void;
    remove: (address: ListAddress, ids: string[]) => void;
    setVisible: (ids: string[], visible: boolean) => void;
    changeFields: (id: string, fields: Record<string, string>) => void;
    hover: (id: string | null) => void;
}

interface BlockEditorState {
    actions: PageBlockActions;
    /** The copied blocks, to paste them into any list that allows their types. */
    clipboard: PageBlock[];
    /** The block under the pointer, in the preview or in the list, and the blocks it is in, so its row lights up at any level. */
    hoveredIds: string[];
    /** The type dragged from the sidebar, which the lists that take it accept. */
    dragType: PageBlockType | null;
    /** The file dragged from the sidebar, which the fields of a media block accept. */
    dragAsset: LibraryAsset | null;
    /** The device of the preview, for values that depend on it. */
    device: PreviewDevice;
    showErrors: boolean;
    /** The blocks changed since saving, marked while the user wants to see them. */
    changedIds: Set<string>;
    /** Keeps the rows by block ID, to scroll the block selected in the preview into view. */
    rowRef: (id: string) => (element: HTMLElement | null) => void;
}

/** Counts the hidden blocks inside a block, so they can be found without opening it. */
function withHiddenInside(block: PageBlock) {
    const hiddenCount = countHidden(Object.values(block.lists).flat());
    return [hiddenCount > 0 ? `${hiddenCount} hidden inside` : undefined, blockSummary(block)].filter(Boolean).join(" · ") || undefined;
}

/** The details of a row, first of all what keeps the block off the website. */
function RowSummary({ block }: { block: PageBlock }) {
    const missing = block.visible ? missingContent(block) : undefined;
    const summary = withHiddenInside(block);
    return (
        <>
            {missing != null && <span className={styles.missingContent}>{missing}</span>}
            {missing != null && summary != null && " · "}
            {summary}
        </>
    );
}

export const BlockEditorContext = createContext<BlockEditorState | null>(null);

function useBlockEditor() {
    const editor = useContext(BlockEditorContext);
    if (editor == null) {
        throw new Error("The block editor needs a BlockEditorContext");
    }
    return editor;
}

function pastableBlocks(clipboard: PageBlock[], list: BlockListDefinition) {
    return list.isFixed ? [] : clipboard.filter((block) => list.allowedTypes.includes(block.type));
}

function fieldState(error: string | undefined, showErrors: boolean) {
    return showErrors && error != null ? "error" : "default";
}

/** Where a block is, for the actions of its menu. */
export interface BlockPlace {
    address: ListAddress;
    list: BlockListDefinition;
    index: number;
    count: number;
    /** The blocks before and after it in its list, to go through them without going up. */
    previousId?: string;
    nextId?: string;
}

function BlockMenu({
    block,
    place,
    hasEdit,
}: {
    block: PageBlock;
    place: BlockPlace;
    /** In a row of the list, where the block isn't open yet and the shortcuts work. */
    hasEdit?: boolean;
}) {
    const { actions, clipboard } = useBlockEditor();
    const [open, setOpen] = useState(false);
    const { address, list, index, count } = place;
    const isFixed = list.isFixed === true;
    const pastable = pastableBlocks(clipboard, list);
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
            {hasEdit && <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => actions.open(block.id)} />}
            <MenuItem
                label="Move up"
                icon={<Icon name="arrow-up" />}
                disabled={isFixed || index === 0}
                onClick={() => actions.reorder(address, index, index - 1)}
            />
            <MenuItem
                label="Move down"
                icon={<Icon name="arrow-down" />}
                disabled={isFixed || index === count - 1}
                onClick={() => actions.reorder(address, index, index + 1)}
            />
            <MenuSeparator />
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} disabled={isFixed} onClick={() => actions.duplicate(address, [block.id])} />
            <MenuItem
                label="Copy"
                icon={<Icon name="copy" />}
                keyboardShortcut={hasEdit ? "mod+c" : undefined}
                disabled={isFixed}
                disabledReason="Only fits into this list, which has a fixed number of items"
                onClick={() => actions.copy([block])}
            />
            <MenuItem
                label="Cut"
                icon={<Icon name="cut" />}
                keyboardShortcut={hasEdit ? "mod+x" : undefined}
                disabled={isFixed}
                disabledReason="This list has a fixed number of items"
                onClick={() => actions.cut(address, [block])}
            />
            <MenuItem
                label={pastable.length > 0 ? `Paste below (${pastable.length})` : "Paste below"}
                icon={<Icon name="paste-add" />}
                keyboardShortcut={hasEdit ? "mod+v" : undefined}
                disabled={pastable.length === 0}
                disabledReason={isFixed ? "This list has a fixed number of items" : "Copy a block that fits here first"}
                onClick={() => actions.paste(address, index + 1, list)}
            />
            <MenuItem
                label={block.visible ? "Hide" : "Show"}
                icon={<Icon name={block.visible ? "eye-off" : "eye"} />}
                onClick={() => actions.setVisible([block.id], !block.visible)}
            />
            <MenuSeparator />
            <MenuItem
                label="Delete"
                icon={<Icon name="trash" />}
                color="error"
                disabled={isFixed}
                disabledReason="This list has a fixed number of items"
                onClick={() => actions.remove(address, [block.id])}
            />
        </Menu>
    );
}

function BlockIcon({ block }: { block: PageBlock }) {
    const thumbnail = blockThumbnail(block);
    return thumbnail != null ? <img className={styles.blockThumbnail} src={thumbnail} alt="" /> : blockTypes[block.type].icon;
}

// The editor focuses this button when it goes back to the list
const openButtonProps = { type: "button" as const, "data-open-block": "" };

function isCopyOrPasteTarget(event: KeyboardEvent) {
    const target = event.target;
    if (!(target instanceof HTMLElement) || target.closest("input, textarea, [contenteditable='true']") != null) {
        return false;
    }
    return (window.getSelection()?.toString() ?? "") === "";
}

/**
 * The blocks of one list. A block opens its fields in place of the list, so each list shows only its own level. With the focus in the
 * list, ⌘C copies the checked blocks or the focused one, and ⌘V pastes below the focused block.
 */
export function BlockListEditor({
    address,
    list,
    blocks,
    headerActions,
}: {
    address: ListAddress;
    list: BlockListDefinition;
    blocks: PageBlock[];
    /** Shown in the list's header while no block is checked, e.g. the editor's tools on the page's level. */
    headerActions?: ReactNode;
}) {
    const { actions, clipboard, hoveredIds, showErrors, changedIds, rowRef, dragType, dragAsset } = useBlockEditor();
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const blockIds = blocks.map((block) => block.id);
    const addButtonRef = useRef<HTMLButtonElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);
    const selectedIds = checkedIds.filter((id) => blockIds.includes(id));
    const selectedBlocks = blocks.filter((block) => selectedIds.includes(block.id));
    const hasSelection = selectedIds.length > 0;
    const noun = list.itemNoun;
    const canChange = !list.isFixed;
    const pastable = pastableBlocks(clipboard, list);
    const pasteIndex = hasSelection ? Math.max(...selectedIds.map((id) => blockIds.indexOf(id))) + 1 : blocks.length;

    /** The buttons of the selection are gone afterwards, so the focus goes to the checkbox beside them. */
    function clearSelection() {
        setCheckedIds([]);
        headerRef.current?.querySelector<HTMLElement>("[role='checkbox'], input")?.focus({ preventScroll: true });
    }

    function onKeyDown(event: KeyboardEvent<HTMLElement>) {
        // The menus are inside the list for React only; Escape there just closes them
        const isInList = event.target instanceof Node && event.currentTarget.contains(event.target);
        if (event.key === "Escape" && hasSelection && isInList && !event.defaultPrevented) {
            event.preventDefault();
            clearSelection();
            return;
        }
        const isCopy = matchesKeyboardShortcut(event, "mod+c");
        const isCut = matchesKeyboardShortcut(event, "mod+x");
        const isPaste = matchesKeyboardShortcut(event, "mod+v");
        if ((!isCopy && !isCut && !isPaste) || !isCopyOrPasteTarget(event)) {
            return;
        }
        const focusedId = event.target instanceof HTMLElement ? event.target.closest<HTMLElement>("[data-block-id]")?.dataset.blockId : undefined;
        if (isCopy || isCut) {
            const copied = hasSelection ? selectedBlocks : blocks.filter((block) => block.id === focusedId);
            if (copied.length > 0 && !list.isFixed) {
                event.preventDefault();
                if (isCut) {
                    actions.cut(address, copied);
                    setCheckedIds([]);
                } else {
                    actions.copy(copied);
                }
            }
        } else if (clipboard.length > 0 && !list.isFixed) {
            event.preventDefault();
            actions.paste(address, focusedId != null ? blockIds.indexOf(focusedId) + 1 : pasteIndex, list);
        }
    }

    return (
        <BlockList
            aria-label={list.label}
            labels={{ add: `Add ${noun}`, insert: `Insert ${noun} here` }}
            onKeyDown={onKeyDown}
            slotProps={{ header: { className: hasSelection ? styles.selectionHeader : undefined } }}
            header={
                <BlockListHeader
                    ref={headerRef}
                    count={blocks.length}
                    selectedCount={selectedIds.length}
                    onSelectAllChange={(selected) => setCheckedIds(selected ? blockIds : [])}
                    actions={
                        hasSelection ? (
                            <BlockSelectionActions
                                hasVisible={selectedBlocks.some((block) => block.visible)}
                                hasHidden={selectedBlocks.some((block) => !block.visible)}
                                isFixed={list.isFixed}
                                pastableCount={pastable.length}
                                onVisibleChange={(visible) => actions.setVisible(selectedIds, visible)}
                                onCopy={() => actions.copy(selectedBlocks)}
                                onDuplicate={() => actions.duplicate(address, selectedIds)}
                                onCut={() => {
                                    actions.cut(address, selectedBlocks);
                                    clearSelection();
                                }}
                                onPaste={() => actions.paste(address, pasteIndex, list)}
                                onRemove={() => {
                                    actions.remove(address, selectedIds);
                                    clearSelection();
                                }}
                                onClear={clearSelection}
                            />
                        ) : (
                            headerActions
                        )
                    }
                    labels={{
                        selectAll: `Select all ${noun}s`,
                        count: (count) => `${count} ${count === 1 ? noun : `${noun}s`}`,
                    }}
                />
            }
            onReorder={canChange ? (fromIndex, toIndex) => actions.reorder(address, fromIndex, toIndex) : undefined}
            acceptsDrop={({ types }) =>
                canChange &&
                dragType != null &&
                (takesNewBlock(address, list, blocks, dragType) || (dragAsset != null && mediaItemType(list) != null)) &&
                types.includes(blockTypeDragFormat)
            }
            onInsertDrop={(index) => actions.insertDragged(address, index, list)}
            onClickCapture={(event) => {
                addButtonRef.current = event.target instanceof Element ? event.target.closest("button") : null;
            }}
            onAdd={
                canChange
                    ? (index) => {
                          if (addButtonRef.current != null) {
                              actions.add(address, index, list, addButtonRef.current);
                          }
                      }
                    : undefined
            }
        >
            {blocks.map((block, index) => {
                const error = blockError(block);
                return (
                    <Block
                        key={block.id}
                        ref={rowRef(block.id)}
                        data-block-id={block.id}
                        data-hovered={hoveredIds.includes(block.id) ? "" : undefined}
                        data-changed={changedIds.has(block.id) ? "" : undefined}
                        className={styles.blockRow}
                        onMouseEnter={() => actions.hover(block.id)}
                        onMouseLeave={() => actions.hover(null)}
                        title={blockTitle(block)}
                        summary={<RowSummary block={block} />}
                        icon={<BlockIcon block={block} />}
                        onSelect={() => actions.open(block.id)}
                        slotProps={{ main: openButtonProps }}
                        visible={block.visible}
                        onVisibleChange={(visible) => actions.setVisible([block.id], visible)}
                        invalid={showErrors && error != null}
                        invalidReason={error}
                        checked={selectedIds.includes(block.id)}
                        onCheckedChange={(checked) =>
                            setCheckedIds((current) => (checked ? [...current, block.id] : current.filter((id) => id !== block.id)))
                        }
                        actions={<BlockMenu block={block} place={{ address, list, index, count: blocks.length }} hasEdit />}
                    />
                );
            })}
        </BlockList>
    );
}

function BlockFieldControl({
    block,
    field,
    error,
    onChange,
}: {
    block: PageBlock;
    field: BlockFieldDefinition;
    error?: string;
    onChange: (value: string) => void;
}) {
    const { showErrors, dragAsset } = useBlockEditor();
    const value = block.fields[field.key] ?? "";
    const name = `${block.id}-${field.key}`;
    const anchorNote = useAnchorNameNote(block.id, block.type === "anchor" ? value : "");
    // Where typing goes on after adding the block
    const needed = field.isNeeded === true ? "" : undefined;
    let control: ReactNode;
    switch (field.kind) {
        case "text":
            control = <Input name={name} data-needed={needed} value={value} onChange={(event) => onChange(event.target.value)} />;
            break;
        case "richText":
            control = <RichTextField name={name} variant={field.variant} value={value} onChange={onChange} />;
            break;
        case "icon":
            control = <AssetPicker kind="image" value={findImage(value)} placeholder="No icon" isPossible={isVectorImage} onChange={onChange} />;
            break;
        case "select":
            control = <Select name={name} value={value} onChange={(next) => next != null && onChange(next)} options={field.options} />;
            break;
        case "segmented":
            control = <SegmentedControl aria-label={field.label} value={value} onChange={onChange} options={field.options} />;
            break;
        case "image":
            control = <AssetPicker kind="image" value={findImage(value)} placeholder="No image" isPossible={isPixelImage} onChange={onChange} />;
            break;
        case "switch":
            return (
                <Switch name={name} description={field.description} checked={value === "true"} onChange={(isOn) => onChange(isOn ? "true" : "")}>
                    {field.label}
                </Switch>
            );
        case "overlay":
            return <OverlayField value={value} onChange={onChange} />;
    }
    const labeled = (
        <Field
            label={field.label}
            description={field.description ?? (field.kind === "icon" ? "An SVG from the assets." : undefined)}
            layout={field.kind === "segmented" ? "group" : field.kind === "richText" ? "stacked" : undefined}
            state={error == null && anchorNote != null ? "warning" : fieldState(error, showErrors)}
            validationMessage={error ?? anchorNote}
        >
            {control}
        </Field>
    );
    if (field.kind === "icon" || field.kind === "image") {
        const isPossible = field.kind === "icon" ? isVectorImage : isPixelImage;
        return (
            <AssetDropArea
                isPossible={dragAsset?.kind === "image" && isPossible(dragAsset)}
                onDrop={() => dragAsset != null && onChange(takeLibraryAsset(dragAsset).id)}
            >
                {labeled}
            </AssetDropArea>
        );
    }
    // The editor's own input can't be marked, so the element around it is
    return field.kind === "richText" ? <div data-needed={needed}>{labeled}</div> : labeled;
}

const largestSpace = spacingScale.at(-1)?.heights.desktop ?? 1;

/**
 * The fields of a space: a size of the design system's spacing scale, which adapts to the screen, or a fixed height.
 */
function SpaceFields({ block }: { block: PageBlock }) {
    const { actions, device } = useBlockEditor();
    const { fields } = block;
    const isFixed = fields.mode === "fixed";
    const change = (changed: Record<string, string>) => actions.changeFields(block.id, { ...fields, ...changed });
    const height = Number(fields.height);
    return (
        <>
            <Field
                label="Type"
                layout="group"
                description={isFixed ? "The same on all devices. Only for special cases." : "Adapts to the screen width – recommended."}
            >
                <SegmentedControl
                    aria-label="Type"
                    value={isFixed ? "fixed" : "dynamic"}
                    onChange={(mode) =>
                        // The fixed height starts at the height on desktop, so the space doesn't jump
                        change(mode === "fixed" ? { mode, height: String(spaceHeight(fields, "desktop")) } : { mode })
                    }
                    options={[
                        { value: "dynamic", label: "Dynamic" },
                        { value: "fixed", label: "Fixed" },
                    ]}
                />
            </Field>
            {isFixed ? (
                <div className={styles.spaceHeight}>
                    <Slider
                        aria-label="Height"
                        className={styles.spaceHeightSlider}
                        min={fixedSpaceHeight.min}
                        max={fixedSpaceHeight.sliderMax}
                        step={fixedSpaceHeight.step}
                        value={Math.min(height, fixedSpaceHeight.sliderMax)}
                        onChange={(value) => change({ height: String(value) })}
                    />
                    <Field label="Height" suffix="px" className={styles.spaceHeightInput}>
                        <NumberInput
                            name={`${block.id}-height`}
                            min={fixedSpaceHeight.min}
                            max={fixedSpaceHeight.max}
                            step={fixedSpaceHeight.step}
                            value={height}
                            onChange={(value) => change({ height: String(value ?? 0) })}
                        />
                    </Field>
                </div>
            ) : (
                <Field
                    label="Size"
                    layout="group"
                    description="The values come from the spacing scale of the design system, see the heights per device below."
                >
                    <SegmentedControl
                        aria-label="Size"
                        overflow="wrap"
                        className={styles.spaceSizes}
                        slotProps={{ group: { className: styles.stackedOptions }, option: { className: styles.stackedOption } }}
                        value={fields.size}
                        onChange={(size) => change({ size })}
                        options={spacingScale.map(({ value, label, heights }) => ({
                            value,
                            label: <span className={styles.spaceSizeLabel}>{label}</span>,
                            textValue: `${label}, ${heights.desktop} px on desktop`,
                            icon: <span className={styles.spaceSizeBar} style={{ "--bar": heights.desktop / largestSpace } as CSSProperties} />,
                        }))}
                    />
                </Field>
            )}
            <ul className={styles.spaceDevices} aria-label="Height per device">
                {previewDevices.map(({ value, label, icon }) => (
                    <li key={value} className={styles.spaceDevice} aria-current={value === device ? "true" : undefined}>
                        <Icon name={icon} />
                        <span>{label}</span>
                        <strong>{spaceHeight(fields, value)} px</strong>
                    </li>
                ))}
            </ul>
            <p className={styles.insertionHint}>Tip: drag the bottom edge of the space in the preview.</p>
        </>
    );
}

/** The state of a block's visibility, with its ancestors in mind. */
function visibilityText(block: PageBlock, isHiddenByParent: boolean) {
    if (block.type === "stage" && !hasStage(block.fields)) {
        return "The page has no stage";
    }
    if (isHiddenByParent) {
        return "Hidden by a parent block";
    }
    if (!block.visible) {
        return "Hidden, not live";
    }
    const missing = missingContent(block);
    return missing != null ? `Not on the website yet · ${missing}` : "Visible";
}

/**
 * The open block: a head with its type, visibility, and actions, then its fields and its lists of nested blocks.
 */
export function PageBlockFields({
    block,
    place,
    isHiddenByParent,
    isInverted = false,
}: {
    block: PageBlock;
    place: BlockPlace;
    isHiddenByParent: boolean;
    /** Whether the block is on something dark, e.g. a dark content group. */
    isInverted?: boolean;
}) {
    const { actions, showErrors, dragAsset } = useBlockEditor();
    const definition = blockTypes[block.type];
    const errors = getOwnErrors(block);
    const lists = definition.lists ?? [];
    const sections = definition.sections ?? [{ keys: [...definition.fields, ...lists].map(({ key }) => key) }];
    const ownFieldsProps = {
        id: block.id,
        fields: block.fields,
        errors: showErrors ? errors : {},
        showErrors,
        dragAsset,
        onChange: (fields: Record<string, string>) => actions.changeFields(block.id, fields),
        onChangeUndoable: (fields: Record<string, string>, message: string) => actions.changeFieldsUndoable(block.id, fields, message),
    };

    /** Fields of another kind of block keep the names they have there, so they change together. */
    function renderField(field: BlockFieldDefinition) {
        const { key } = field;
        const fieldId = `${block.id}-${key}`;
        const part = pickFields(block.fields, key);
        const withPart = (changed: Record<string, string>) => ({ ...block.fields, ...prefixFields(changed, key) });
        switch (field.kind) {
            case "media":
                return (
                    <MediaBlockFields
                        id={fieldId}
                        isBackground
                        fields={part}
                        showErrors={showErrors}
                        dragAsset={dragAsset}
                        onChange={(changed) => actions.changeFields(block.id, withPart(changed))}
                        onDropMedia={(asset) => actions.replaceMedia(block.id, asset)}
                        onMoveVideo={(changed, message) => actions.changeFieldsUndoable(block.id, withPart(changed), message)}
                    />
                );
            case "link":
                return (
                    <LinkFields
                        id={fieldId}
                        isExternal={field.isExternal}
                        fields={part}
                        showErrors={showErrors}
                        onChange={(changed) => actions.changeFields(block.id, withPart(changed))}
                    />
                );
            case "table":
                return <TableBlockFields key={block.id} {...ownFieldsProps} />;
            default:
                return (
                    <BlockFieldControl
                        block={block}
                        field={field}
                        error={errors[key]}
                        onChange={(value) => actions.changeFields(block.id, { ...block.fields, [key]: value })}
                    />
                );
        }
    }

    return (
        <div className={styles.blockFields}>
            <div className={styles.openBlockHead}>
                <span className={styles.openBlockIcon}>
                    <BlockIcon block={block} />
                </span>
                <span className={styles.openBlockName}>
                    <strong>{blockLabel(block)}</strong>
                    <span className={styles.openBlockState} data-hidden={!isOnWebsite(block) || isHiddenByParent ? "" : undefined}>
                        {visibilityText(block, isHiddenByParent)}
                    </span>
                </span>
                {/* The page has its stage at a fixed place, or none */}
                {block.type !== "stage" && (
                    <span className={styles.openBlockActions}>
                        <Tooltip content={block.visible ? "Hide · not shown on the website" : "Show on the website"}>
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
                            <Tooltip content="Previous block · ⌥↑">
                                <IconButton
                                    variant="text"
                                    color="secondary"
                                    size="small"
                                    aria-label="Previous block"
                                    disabled={place.previousId == null}
                                    onClick={() => place.previousId != null && actions.open(place.previousId)}
                                >
                                    <Icon name="chevron-up" />
                                </IconButton>
                            </Tooltip>
                            <Tooltip content="Next block · ⌥↓">
                                <IconButton
                                    variant="text"
                                    color="secondary"
                                    size="small"
                                    aria-label="Next block"
                                    disabled={place.nextId == null}
                                    onClick={() => place.nextId != null && actions.open(place.nextId)}
                                >
                                    <Icon name="chevron-down" />
                                </IconButton>
                            </Tooltip>
                        </span>
                        <BlockMenu block={block} place={place} />
                    </span>
                )}
            </div>
            {block.type === "space" && <SpaceFields block={block} />}
            {block.type === "columns" && (
                <ColumnsFields
                    id={block.id}
                    fields={block.fields}
                    onChange={ownFieldsProps.onChange}
                    unusedBlockCount={block.lists.columns[1]?.lists.content.length ?? 0}
                />
            )}
            {block.type === "callToAction" && <CallToActionFields key={block.id} {...ownFieldsProps} isInverted={isInverted} />}
            {block.type === "media" && (
                <MediaBlockFields
                    id={block.id}
                    fields={block.fields}
                    showErrors={showErrors}
                    dragAsset={dragAsset}
                    onChange={(fields) => actions.changeFields(block.id, fields)}
                    onDropMedia={(asset) => actions.replaceMedia(block.id, asset)}
                    onMoveVideo={(fields, message) => actions.changeFieldsUndoable(block.id, fields, message)}
                />
            )}
            {sections.map(({ title, keys }) => {
                const contents = keys.flatMap((key) => {
                    const field = definition.fields.find((candidate) => candidate.key === key);
                    const list = lists.find((candidate) => candidate.key === key);
                    if (!((field ?? list)?.isShown?.(block.fields) ?? true)) {
                        return [];
                    }
                    return [
                        <Fragment key={key}>
                            {field != null && renderField(field)}
                            {list != null && <NestedList block={block} list={list} />}
                        </Fragment>,
                    ];
                });
                if (title == null || contents.length === 0) {
                    return contents;
                }
                return (
                    <Section key={title} title={title} gap="fields" slots={{ title: "h3" }} className={styles.groupSettings}>
                        {contents}
                    </Section>
                );
            })}
            {/* The blocks inside are what editors come for, the settings change rarely */}
            {block.type === "contentGroup" && (
                <Section title="Settings" gap="fields" slots={{ title: "h3" }} className={styles.groupSettings}>
                    <ContentGroupFields {...ownFieldsProps} />
                </Section>
            )}
        </div>
    );
}

function NestedList({ block, list }: { block: PageBlock; list: BlockListDefinition }) {
    const blocks = shownBlocks(block, list);
    const note = list.note?.(blocks);
    return (
        <Field label={list.label} layout="group" state={note != null ? "warning" : "default"} validationMessage={note}>
            <BlockListEditor key={block.id} address={{ parentId: block.id, listKey: list.key }} list={list} blocks={blocks} />
        </Field>
    );
}
