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

export interface ExtractTextContentsOptions {
    includeInvisibleContent: boolean;
    /**
     * Whether a block without its own `extractTextContents` warns in development that its texts are left out. Turn it off for a caller
     * that reads the texts of a block's fields itself.
     *
     * @default true
     */
    warnIfNotImplemented?: boolean;
}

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
    previewContent: (state: State, context: BlockContext) => PreviewContent[];
    dynamicDisplayName?: (state: State) => ReactNode;
    anchors?: (state: State) => string[];
    dependencies?: (state: State) => BlockDependency[];
    replaceDependenciesInOutput: (output: OutputApi, replacements: ReplaceDependencyObject[]) => OutputApi;
    resolveDependencyPath: (state: State, jsonPath: string) => string;
    extractTextContents?: (state: State, options: ExtractTextContentsOptions) => string[];
    /**
     * Translates all translatable text content within a block's state.
     * Each block decides what is translatable (e.g., RTE content, plain text fields)
     * and what should remain unchanged (e.g., URLs, email addresses).
     * Container blocks recursively delegate to their children.
     */
    translateContent?: (state: State, translate: (text: string) => Promise<string>) => Promise<State>;
    icon?: (state: State) => ReactNode;
    /**
     * The blocks directly nested in this block, e.g., the items of a blocks block or the block fields of a composite block. It lets a
     * tool reach and change a nested block without knowing what kind of block holds it.
     */
    children?: BlockChildren<State>;
    /**
     * Set by a block holding a list of blocks that can be added, removed, reordered, shown, and hidden, e.g., a blocks block or a list
     * block. Its `children` are the list's items.
     */
    list?: BlockList<State>;
}

export interface BlockChildren<State> {
    get: (state: State) => BlockChild[];
    /** Returns the state with the state of the child named by `segment` replaced. Throws when the block has no such child. */
    replace: (state: State, segment: string, childState: unknown) => State;
}

export interface BlockChild {
    /**
     * Names the child among the block's children: the key of a list item or a column, the name of a block field, the type of a one-of
     * block's variant, or `block` for the block of an optional block.
     */
    segment: string;
    block: BlockInterface;
    state: unknown;
    /** The type of a list item, a key of the list's `supportedBlocks`. */
    type?: string;
    /** Whether a list item is visible. */
    visible?: boolean;
}

/**
 * Changes the items of a list of blocks as the list's Admin component does, keeping `minVisibleBlocks` and `maxVisibleBlocks`.
 * The methods return the new state, and throw when no item has the given key, or when a change would break the limits.
 */
export interface BlockList<State> {
    /** The blocks an item can be, by type. A list block, whose items are all of one block, has a single type: the block's name. */
    supportedBlocks: Record<string, BlockInterface>;
    minVisibleBlocks?: number;
    maxVisibleBlocks?: number;
    /**
     * Adds an item of the given type, with the default values of the list's additional item fields, and visible unless the list shows
     * `maxVisibleBlocks` already, as the list's "add block" does. `state` defaults to the block's default values, and without `index`,
     * the item is appended.
     */
    insert: (state: State, item: { type: string; state?: unknown; index?: number }) => { state: State; key: string };
    remove: (state: State, key: string) => State;
    /** `index` is the item's position in the resulting order, clamped to the list. */
    move: (state: State, key: string, index: number) => State;
    setVisibility: (state: State, key: string, visible: boolean) => State;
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
