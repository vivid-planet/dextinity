import { type ReactNode, useState } from "react";

import { Block } from "../../../components/blockList/Block";
import { BlockList } from "../../../components/blockList/BlockList";
import { BlockListHeader } from "../../../components/blockList/BlockListHeader";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Input } from "../../../components/input/Input";
import { Menu } from "../../../components/menu/Menu";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { Picker } from "../../../components/picker/Picker";
import { SegmentedControl } from "../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../components/select/Select";
import { Textarea } from "../../../components/textarea/Textarea";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import { AssetDialog } from "./AssetDialog";
import type { Asset } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import {
    blockError,
    type BlockFieldDefinition,
    type BlockListDefinition,
    blockSummary,
    blockThumbnail,
    blockTitle,
    blockTypes,
    findImage,
    getOwnErrors,
    type ListAddress,
    type PageBlock,
    shownBlocks,
} from "./pageBlocks";

/** What the block lists and fields change; the editor applies it to the page's blocks. */
export interface PageBlockActions {
    open: (id: string) => void;
    add: (address: ListAddress, index: number, list: BlockListDefinition) => void;
    reorder: (address: ListAddress, fromIndex: number, toIndex: number) => void;
    duplicate: (address: ListAddress, ids: string[]) => void;
    remove: (address: ListAddress, ids: string[]) => void;
    setVisible: (ids: string[], visible: boolean) => void;
    changeFields: (id: string, fields: Record<string, string>) => void;
}

function fieldState(error: string | undefined, showErrors: boolean) {
    return showErrors && error != null ? "error" : "default";
}

function BlockMenu({ isFixed, onDuplicate, onDelete }: { isFixed?: boolean; onDuplicate: () => void; onDelete: () => void }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            disabled={isFixed}
            trigger={
                <IconButton variant="text" color="secondary" size="small" aria-label="More actions">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={onDuplicate} />
            <MenuSeparator />
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={onDelete} />
        </Menu>
    );
}

function BulkAction({ label, icon, disabled, onClick }: { label: string; icon: ReactNode; disabled: boolean; onClick: () => void }) {
    return (
        <Tooltip content={label}>
            <IconButton variant="text" color="secondary" size="small" aria-label={label} disabled={disabled} onClick={onClick}>
                {icon}
            </IconButton>
        </Tooltip>
    );
}

function BlockIcon({ block }: { block: PageBlock }) {
    const thumbnail = blockThumbnail(block);
    return thumbnail != null ? <img className={styles.blockThumbnail} src={thumbnail} alt="" /> : blockTypes[block.type].icon;
}

interface BlockListEditorProps {
    address: ListAddress;
    list: BlockListDefinition;
    blocks: PageBlock[];
    actions: PageBlockActions;
    showErrors: boolean;
    /** Keeps the rows by block ID, to scroll the block selected in the preview into view. */
    rowRef: (id: string) => (element: HTMLElement | null) => void;
}

/**
 * The blocks of one list. A block opens its fields in place of the list, so each list shows only its own level.
 */
export function BlockListEditor({ address, list, blocks, actions, showErrors, rowRef }: BlockListEditorProps) {
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const blockIds = blocks.map((block) => block.id);
    const selectedIds = checkedIds.filter((id) => blockIds.includes(id));
    const hasSelection = selectedIds.length > 0;
    const noun = list.itemNoun;
    const canChange = !list.isFixed;

    function removeSelected() {
        actions.remove(address, selectedIds);
        setCheckedIds([]);
    }

    return (
        <BlockList
            aria-label={list.label}
            labels={{ add: `Add ${noun}`, insert: `Insert ${noun} here` }}
            header={
                <BlockListHeader
                    count={blocks.length}
                    selectedCount={selectedIds.length}
                    onSelectAllChange={(selected) => setCheckedIds(selected ? blockIds : [])}
                    labels={{
                        selectAll: `Select all ${noun}s`,
                        count: (count) => `${count} ${count === 1 ? noun : `${noun}s`}`,
                    }}
                    actions={
                        <>
                            <BulkAction
                                label="Show selected"
                                icon={<Icon name="eye" />}
                                disabled={!hasSelection}
                                onClick={() => actions.setVisible(selectedIds, true)}
                            />
                            <BulkAction
                                label="Hide selected"
                                icon={<Icon name="eye-off" />}
                                disabled={!hasSelection}
                                onClick={() => actions.setVisible(selectedIds, false)}
                            />
                            {canChange && (
                                <>
                                    <BulkAction
                                        label="Duplicate selected"
                                        icon={<Icon name="duplicate" />}
                                        disabled={!hasSelection}
                                        onClick={() => actions.duplicate(address, selectedIds)}
                                    />
                                    <BulkAction
                                        label="Delete selected"
                                        icon={<Icon name="trash" />}
                                        disabled={!hasSelection}
                                        onClick={removeSelected}
                                    />
                                </>
                            )}
                        </>
                    }
                />
            }
            onReorder={canChange ? (fromIndex, toIndex) => actions.reorder(address, fromIndex, toIndex) : undefined}
            onAdd={canChange ? (index) => actions.add(address, index, list) : undefined}
        >
            {blocks.map((block) => {
                const error = blockError(block);
                return (
                    <Block
                        key={block.id}
                        ref={rowRef(block.id)}
                        title={blockTitle(block)}
                        summary={blockSummary(block)}
                        icon={<BlockIcon block={block} />}
                        onSelect={() => actions.open(block.id)}
                        visible={block.visible}
                        onVisibleChange={(visible) => actions.setVisible([block.id], visible)}
                        invalid={showErrors && error != null}
                        invalidReason={error}
                        checked={selectedIds.includes(block.id)}
                        onCheckedChange={(checked) =>
                            setCheckedIds((current) => (checked ? [...current, block.id] : current.filter((id) => id !== block.id)))
                        }
                        actions={
                            <BlockMenu
                                isFixed={list.isFixed}
                                onDuplicate={() => actions.duplicate(address, [block.id])}
                                onDelete={() => actions.remove(address, [block.id])}
                            />
                        }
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
    showErrors,
    onChange,
}: {
    block: PageBlock;
    field: BlockFieldDefinition;
    error?: string;
    showErrors: boolean;
    onChange: (value: string) => void;
}) {
    const [isAssetDialogOpen, setIsAssetDialogOpen] = useState(false);
    const value = block.fields[field.key] ?? "";
    const name = `${block.id}-${field.key}`;
    let control: ReactNode;
    switch (field.kind) {
        case "text":
            control = <Input name={name} value={value} onChange={(event) => onChange(event.target.value)} />;
            break;
        case "textarea":
            control = <Textarea name={name} rows={field.key === "text" ? 6 : 3} value={value} onChange={(event) => onChange(event.target.value)} />;
            break;
        case "select":
            control = <Select name={name} value={value} onChange={(next) => onChange(next ?? "")} options={field.options} />;
            break;
        case "segmented":
            control = <SegmentedControl aria-label={field.label} value={value} onChange={onChange} options={field.options} />;
            break;
        case "image": {
            const image = findImage(value);
            control = (
                <>
                    <Picker<Asset>
                        value={image}
                        renderValue={(asset) => asset.name}
                        icon={<Icon name="image" />}
                        placeholder="No image"
                        onOpen={() => setIsAssetDialogOpen(true)}
                        onClear={() => onChange("")}
                    />
                    {isAssetDialogOpen && (
                        <AssetDialog
                            open={isAssetDialogOpen}
                            onOpenChange={setIsAssetDialogOpen}
                            value={image}
                            onChange={(asset) => onChange(asset.id)}
                        />
                    )}
                </>
            );
            break;
        }
    }
    return (
        <Field
            label={field.label}
            description={field.description}
            required={field.required}
            layout={field.kind === "segmented" ? "group" : undefined}
            state={fieldState(error, showErrors)}
            validationMessage={error}
        >
            {control}
        </Field>
    );
}

/**
 * The fields of the open block, followed by its lists of nested blocks.
 */
export function PageBlockFields({
    block,
    actions,
    showErrors,
    rowRef,
}: {
    block: PageBlock;
    actions: PageBlockActions;
    showErrors: boolean;
    rowRef: BlockListEditorProps["rowRef"];
}) {
    const definition = blockTypes[block.type];
    const errors = getOwnErrors(block);
    const shownFields = definition.fields.filter((field) => field.isShown?.(block.fields) ?? true);
    return (
        <div className={styles.blockFields}>
            {shownFields.map((field) => (
                <BlockFieldControl
                    key={field.key}
                    block={block}
                    field={field}
                    error={errors.fields[field.key]}
                    showErrors={showErrors}
                    onChange={(value) => actions.changeFields(block.id, { ...block.fields, [field.key]: value })}
                />
            ))}
            {(definition.lists ?? []).map((list) => {
                const listError = errors.lists[list.key];
                return (
                    <Field key={list.key} label={list.label} layout="group" state={fieldState(listError, showErrors)} validationMessage={listError}>
                        <BlockListEditor
                            key={block.id}
                            address={{ parentId: block.id, listKey: list.key }}
                            list={list}
                            blocks={shownBlocks(block, list)}
                            actions={actions}
                            showErrors={showErrors}
                            rowRef={rowRef}
                        />
                    </Field>
                );
            })}
            {shownFields.length === 0 && (definition.lists ?? []).length === 0 && <p className={styles.insertionHint}>This block has no settings.</p>}
        </div>
    );
}
