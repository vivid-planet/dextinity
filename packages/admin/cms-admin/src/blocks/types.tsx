import type { ComponentType, Dispatch, ReactElement, ReactNode, SetStateAction } from "react";
import { FormattedMessage, type MessageDescriptor } from "react-intl";

import type { BlockContext } from "./context/BlockContext";

export interface BlockPreviewContext {
    showVisibleOnly?: boolean;
    parentUrl: string;
    parentUrlSubRoute?: string;
}

interface AdminMetaInterface {
    route: string;
}

export interface BlockPreviewStateInterface {
    adminMeta?: AdminMetaInterface;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface BlockAdminComponentProps<S = any> {
    state: S;
    updateState: Dispatch<SetStateAction<S>>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BlockAdminComponent<S = any> = ComponentType<BlockAdminComponentProps<S>>;

export interface BlockAdminComponentPart {
    key: string;
    label: ReactNode;
    content: ReactNode;
}

interface PreviewImage {
    src: string;
    width: number;
    height: number;
}

export type PreviewContentImage = { type: "image"; content: PreviewImage };
export function isPreviewContentTextRule(content: PreviewContent): content is PreviewContentText {
    return content.type === "text";
}

type PreviewContentText = { type: "text"; content: ReactNode };

export function isPreviewContentImageRule(content: PreviewContent): content is PreviewContentImage {
    return content.type === "image";
}

export type PreviewContent = PreviewContentImage | PreviewContentText;

export type BlockDependency = { targetGraphqlObjectType: string; id: string; data?: unknown };

export type ReplaceDependencyObject = { originalId: string; replaceWithId: string | undefined; type: string };

/**
 * A block that another block holds directly, as returned by `BlockMethods.childBlocks`.
 */
export interface ChildBlock {
    /**
     * Identifies the child in its parent block: the item key in a blocks, list, or columns block, the field name in a composite block, the type of the active variant in a one-of block, and `"block"` in an optional block.
     */
    key: string;
    block: BlockInterface;
    state: unknown;
    /** The type of an item of a blocks block. */
    type?: string;
    /** Whether an item of a blocks, list, or columns block, or the block of an optional block, is shown. */
    visible?: boolean;
}

/**
 * The block types a new child of a `ChildBlockListMethods` block can be: one of several types in a blocks block, or always the same block in a list block, whose items have no type.
 */
export type ChildBlockListTypes =
    { supportedBlocks: Record<string, BlockInterface>; block?: never } | { block: BlockInterface; supportedBlocks?: never };

/**
 * Changes the items of a block that holds a list of child blocks the user adds, removes, moves, shows, and hides, i.e., a blocks block or a list block.
 * The methods return the new state and throw when a key is not one of the block's items.
 */
export type ChildBlockListMethods<State> = ChildBlockListTypes & {
    maxVisibleBlocks?: number;
    /**
     * Adds an item, with the default values of the block's additional item fields, and visible unless `maxVisibleBlocks` are visible already, as when the user adds one.
     * `type` is required in a blocks block and ignored in a list block. `state` defaults to the default values of the block.
     * Without `index`, the item is appended.
     */
    insert: (state: State, child: { type?: string; state?: unknown; index?: number }) => { state: State; key: string };
    remove: (state: State, key: string) => State;
    /** `index` is the item's position in the resulting order, clamped to the list. */
    move: (state: State, key: string, index: number) => State;
    /** Throws when showing an item would exceed `maxVisibleBlocks`. */
    setVisibility: (state: State, key: string, visible: boolean) => State;
};

export interface BlockMethods<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    InputApi = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    State = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    OutputApi = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    PreviewState = any,
> {
    defaultValues: () => State;
    /**
     * Converts a block's API data into the state of the block's Admin component.
     */
    input2State: (v: InputApi) => State;
    /**
     * Converts the state of the block's Admin component into the data sent to the API when saving.
     */
    state2Output: (v: State) => OutputApi;
    /**
     * Converts the data sent to the API when saving into the state of the block's Admin component.
     */
    output2State: (output: OutputApi, context: BlockContext) => Promise<State>;
    /**
     * Converts a block's Admin component state into block data for the block preview, e.g., when rendering a block in the Admin's preview.
     */
    createPreviewState: (v: State, previewCtx: BlockPreviewContext & BlockContext) => PreviewState;
    isValid: (state: State) => Promise<boolean> | boolean;
    childBlockCount?: (state: State) => number;
    /**
     * The blocks this block holds directly, with their states. Implemented by blocks that hold other blocks.
     * The fields of a composite block that aren't blocks of their own, such as a select, are part of the composite block's state and not listed.
     */
    childBlocks?: (state: State) => ChildBlock[];
    /**
     * Returns the state with the state of the child block `key` (see `ChildBlock.key`) replaced. Throws when there is no such child.
     */
    updateChildBlock?: (state: State, key: string, childState: unknown) => State;
    /**
     * Implemented by blocks whose children are a list the user changes, i.e., blocks blocks and list blocks.
     */
    childBlockList?: ChildBlockListMethods<State>;
    previewContent: (state: State, context: BlockContext) => PreviewContent[];
    dynamicDisplayName?: (state: State) => ReactNode;
    anchors?: (state: State) => string[];
    dependencies?: (state: State) => BlockDependency[];
    replaceDependenciesInOutput: (output: OutputApi, replacements: ReplaceDependencyObject[]) => OutputApi;
    resolveDependencyPath: (state: State, jsonPath: string) => string;
    extractTextContents?: (state: State, options: { includeInvisibleContent: boolean }) => string[];
    /**
     * Translates all translatable text content within a block's state.
     * Each block decides what is translatable (e.g., RTE content, plain text fields)
     * and what should remain unchanged (e.g., URLs, email addresses).
     * Container blocks recursively delegate to their children.
     */
    translateContent?: (state: State, translate: (text: string) => Promise<string>) => Promise<State>;
    icon?: (state: State) => ReactNode;
}

export interface AnonymousBlockInterface<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    InputApi = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    State = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    OutputApi = any,
    PreviewState = InputApi & BlockPreviewStateInterface,
> extends BlockMethods<InputApi, State, OutputApi, PreviewState> {
    AdminComponent: BlockAdminComponent<State>;
    definesOwnPadding?: boolean;
    definesOwnTitle?: boolean;
    extractTextContents?: BlockMethods<InputApi, State, OutputApi, PreviewState>["extractTextContents"];
}

export interface BlockInterface<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    InputApi = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    State = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    OutputApi = any,
    PreviewState extends BlockPreviewStateInterface = InputApi & BlockPreviewStateInterface,
> extends AnonymousBlockInterface<InputApi, State, OutputApi, PreviewState> {
    name: string;
    displayName: ReactNode;
    category: BlockCategory | CustomBlockCategory;
    tags?: Array<MessageDescriptor | string>;
}

export interface RootBlockInterface<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    InputApi = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    State = any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    OutputApi = any,
    PreviewState extends BlockPreviewStateInterface = InputApi & BlockPreviewStateInterface,
> extends Omit<BlockInterface<InputApi, State, OutputApi, PreviewState>, "AdminComponent" | "Preview"> {
    adminComponentParts: (p: BlockAdminComponentProps<State>) => BlockAdminComponentPart[];
}

// internal helper to extract one of the 3 generic-types from BlockInterface
type ExtractGenericTypesFromBlockInterface<B extends BlockMethods, IDX extends 0 | 1 | 2 = 1> = B extends BlockMethods
    ? B extends BlockMethods<infer InputApi, infer State, infer OutputApi>
        ? [InputApi, State, OutputApi][IDX]
        : // eslint-disable-next-line @typescript-eslint/no-explicit-any
          any
    : // eslint-disable-next-line @typescript-eslint/no-explicit-any
      any;

// public helper to extract InputApi | State | OutputApi from a block-interface or a block-factory
export type BlockState<B extends BlockMethods> = ExtractGenericTypesFromBlockInterface<B, 1>; // State is the 2. generic
export type BlockInputApi<B extends BlockMethods> = ExtractGenericTypesFromBlockInterface<B, 0>; // InputApi is the 1. generic
export type BlockOutputApi<B extends BlockMethods> = ExtractGenericTypesFromBlockInterface<B, 2>; // OutputApi is the 3. generic

export enum BlockCategory {
    TextAndContent = "TextAndContent",
    Media = "Media",
    Navigation = "Navigation",
    Teaser = "Teaser",
    StructuredContent = "StructuredContent",
    Layout = "Layout",
    Form = "Form",
    Other = "Other",
}

export type CustomBlockCategory = { id: string; label: string | ReactElement<MessageDescriptor>; insertBefore?: BlockCategory };

export const blockCategoryLabels = {
    [BlockCategory.TextAndContent]: <FormattedMessage id="dextinity.blocks.category.textAndContent" defaultMessage="Text & Content" />,
    [BlockCategory.Media]: <FormattedMessage id="dextinity.blocks.category.media" defaultMessage="Media" />,
    [BlockCategory.Navigation]: <FormattedMessage id="dextinity.blocks.category.navigation" defaultMessage="Navigation" />,
    [BlockCategory.Teaser]: <FormattedMessage id="dextinity.blocks.category.teaser" defaultMessage="Teaser" />,
    [BlockCategory.StructuredContent]: <FormattedMessage id="dextinity.blocks.category.structuredContent" defaultMessage="Structured Content" />,
    [BlockCategory.Layout]: <FormattedMessage id="dextinity.blocks.category.layout" defaultMessage="Layout" />,
    [BlockCategory.Form]: <FormattedMessage id="dextinity.blocks.category.form" defaultMessage="Form" />,
    [BlockCategory.Other]: <FormattedMessage id="dextinity.blocks.category.other" defaultMessage="Other" />,
};

export interface LinkBlockInterface<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    State = any,
> {
    url2State?: (url: string) => State | false;
}

export interface ReadOnlyBlockRenderInterface<State = unknown> {
    /** Renders the block's state without an editing UI. */
    ReadOnlyComponent(props: { state: State }): ReactNode;
}
