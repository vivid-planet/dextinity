import { clsx } from "clsx";
import {
    type CSSProperties,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
    type RefObject,
    useEffect,
    useRef,
    useState,
} from "react";

import { keysByContent } from "../../utils/keysByContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { StuckHeaderContext, useStuckHeader } from "../../utils/useStuckHeader";
import { Panel } from "../panel/Panel";
import { Skeleton } from "../skeleton/Skeleton";
import styles from "./EditLayout.module.scss";

/** How the editor and the preview share an edit page. */
export type EditLayoutVariant = "page" | "form" | "formWithPreview" | "formWithBlocks" | "media";
/** The pane of an edit page shown in narrow layouts. */
export type EditLayoutPane = "editor" | "preview";

export interface EditLayoutLabels {
    /** The accessible name of the handle that resizes the editor panel of a page. */
    resizeHandle: string;
}

const defaultLabels: EditLayoutLabels = {
    resizeHandle: "Width of the editor",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type EditLayoutOwnerState = {
    /** How the editor and the preview share the page. */
    variant: EditLayoutVariant;
    /** The pane shown in narrow layouts, where the preview and the editor don't fit next to each other. */
    pane: EditLayoutPane;
    /** Whether the page has a preview. */
    preview: boolean;
    /** Whether the form has a side column. */
    aside: boolean;
    /** Placeholders stand in for the editor, the preview, and the side column while their content loads. */
    loading: boolean;
    /** Whether the header stays in view while the page scrolls. */
    stickyHeader: boolean;
    /** Whether the editor panel of a page can be resized with the handle between the preview and the editor. */
    resizable: boolean;
    /** Whether the sticky header is currently held in place, with the page scrolling behind it. */
    headerStuck: boolean;
};

export interface EditLayoutSlotProps {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<EditLayoutOwnerState, "div">;
    /** Props for the `paneSwitch` slot. */
    paneSwitch?: SlotPropsValue<EditLayoutOwnerState, "div">;
    /** Props for the `body` slot, which holds the panes. */
    body?: SlotPropsValue<EditLayoutOwnerState, "div">;
    /** Props for the `editor` slot. */
    editor?: SlotPropsValue<EditLayoutOwnerState, "div">;
    /** Props for the `preview` slot. */
    preview?: SlotPropsValue<EditLayoutOwnerState, "div">;
    /** Props for the `aside` slot. */
    aside?: SlotPropsValue<EditLayoutOwnerState, "aside">;
    /** Props for the `resizeHandle` slot, the handle between the preview and the editor panel of a resizable page. */
    resizeHandle?: SlotPropsValue<EditLayoutOwnerState, "div">;
}

export interface EditLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /**
     * How the editor and the preview share the page:
     *
     * - `page`: a page with blocks — the preview on the left, the editor panel with the tabs Blocks, SEO, and Settings on the right.
     * - `form`: structured content — the fields in sections, optionally with a side column.
     * - `formWithPreview`: the fields on the left, the preview on the right.
     * - `formWithBlocks`: the preview on the left, the fields and blocks on the right.
     * - `media`: a file such as an image, a video, or a document — the file on the left at its own height, the panel with its settings on
     *   the right.
     *
     * @defaultValue `"form"`
     */
    variant?: EditLayoutVariant;
    /**
     * A `PageHeader` with back before the title, kind and scope, status, and the save state and Save at the end. Saving stays the only
     * primary action.
     */
    header: ReactNode;
    /**
     * The preview, e.g. a `DevicePreview`. Shown in all variants but `form`; it fills the viewport's height and stays in view, except in
     * `media`.
     *
     * In `media`, the preview is the file, e.g. a `FocalPointPicker`, followed by more panels, stacked with a gap. It keeps its own height
     * and scrolls with the page. To keep the whole file in view, limit its height to `--dextinity-edit-layout-media-max-height`, the room
     * between the header and the bottom of the viewport.
     */
    preview?: ReactNode;
    /** The side column of a `form`, e.g. status and the danger zone, as panels stacked with a gap. Stays in view while the form scrolls. */
    aside?: ReactNode;
    /** The accessible name of the side column. */
    asideLabel?: string;
    /**
     * Switches between the editor and the preview in narrow layouts, e.g. a `SegmentedControl` bound to `pane`; hidden otherwise. In
     * `media`, narrow layouts show the file above the panel, without a switch.
     */
    paneSwitch?: ReactNode;
    /**
     * The pane shown in narrow layouts, where only one of editor and preview fits. Not used in `media`. A `page` keeps the preview next to
     * the editor down to a narrower width than the form variants, as long as the preview still shows a phone.
     *
     * @defaultValue `"editor"`
     */
    pane?: EditLayoutPane;
    /**
     * Shows placeholders in the shape of the variant instead of the editor, the preview, and the side column, e.g. while the edited
     * item loads. The header stays, so it can show what is known already.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /**
     * Keeps the header with back, title, and Save in view while the page scrolls, below the top bar. While it sticks, it gets a
     * background, and the preview and the side column stick below it. Off, the header scrolls with the page.
     *
     * @defaultValue `true`
     */
    stickyHeader?: boolean;
    /**
     * The width of the editor panel of a `page` in pixels. Unset, the panel takes the width of `--dextinity-edit-layout-panel-width`.
     * The panel stays between `--dextinity-edit-layout-panel-min-width` and `--dextinity-edit-layout-panel-max-width`, and the preview
     * keeps at least `--dextinity-edit-layout-preview-min-width`, so a narrower window makes the panel narrower.
     */
    panelWidth?: number;
    /**
     * Called with the new width of the editor panel while the user drags the handle between the preview and the editor, or moves it with
     * the arrow keys, and with `undefined` on a double click, which restores the default width. With it, a `page` shows the handle.
     */
    onPanelWidthChange?: (width: number | undefined) => void;
    /** The built-in texts. */
    labels?: Partial<EditLayoutLabels>;
    /** The editor: the panel with the blocks, or the fields in sections. Several panels stack with a gap between them. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: EditLayoutSlotProps;
}

/**
 * The layout of an edit page: the header, then the editor next to a preview of the result. Pages always have the preview on the left and
 * the blocks on the right; structured content uses one of the three form variants, and a file such as an image uses `media`.
 */
export const EditLayout = forwardRef<HTMLDivElement, EditLayoutProps>(function EditLayout(
    {
        variant = "form",
        header,
        children,
        preview,
        aside,
        asideLabel,
        paneSwitch,
        pane = "editor",
        loading = false,
        stickyHeader = true,
        panelWidth,
        onPanelWidthChange,
        labels: labelsProp,
        className,
        slotProps,
        style,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const showsPreview = variant !== "form" && (preview != null || loading);
    const resizable = variant === "page" && showsPreview && onPanelWidthChange != null;
    const showsAside = variant === "form" && aside != null;
    const rootRef = useRef<HTMLDivElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const headerRef = useRef<HTMLDivElement>(null);
    const headerStuck = useStuckHeader(rootRef, headerRef, stickyHeader);
    const editorRef = useRef<HTMLDivElement>(null);
    const ownerState: EditLayoutOwnerState = {
        variant,
        pane,
        preview: showsPreview,
        aside: showsAside,
        loading,
        stickyHeader,
        headerStuck,
        resizable,
    };

    const headerProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const setHeaderRef = useMergedRef(headerRef, headerProps.ref);
    const paneSwitchProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.paneSwitch },
        slotProps: slotProps?.paneSwitch,
        ownerState,
    });
    const bodyProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.body, "aria-busy": loading || undefined },
        slotProps: slotProps?.body,
        ownerState,
    });
    const editorProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.editor },
        slotProps: slotProps?.editor,
        ownerState,
    });
    const setEditorRef = useMergedRef(editorRef, editorProps.ref);
    const previewProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.preview },
        slotProps: slotProps?.preview,
        ownerState,
    });
    const asideProps = resolveSlotProps<EditLayoutOwnerState, "aside", "aside">({
        ownProps: { className: styles.aside, "aria-label": asideLabel },
        slotProps: slotProps?.aside,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={setRootRef}
            data-variant={ownerState.variant}
            data-pane={ownerState.pane}
            data-preview={ownerState.preview ? "" : undefined}
            data-aside={ownerState.aside ? "" : undefined}
            data-loading={ownerState.loading ? "" : undefined}
            data-sticky-header={ownerState.stickyHeader ? "" : undefined}
            data-resizable={ownerState.resizable ? "" : undefined}
            className={clsx(styles.root, className)}
            style={
                variant === "page" && showsPreview && panelWidth != null
                    ? ({ ...style, "--_panel-width": `${panelWidth}px` } as CSSProperties)
                    : style
            }
        >
            <div {...headerProps} ref={setHeaderRef} data-stuck={headerStuck ? "" : undefined}>
                <StuckHeaderContext.Provider value={headerStuck}>{header}</StuckHeaderContext.Provider>
            </div>
            {showsPreview && variant !== "media" && paneSwitch != null && <div {...paneSwitchProps}>{paneSwitch}</div>}
            <div {...bodyProps}>
                {showsPreview && variant !== "formWithPreview" && <div {...previewProps}>{loading ? <PreviewPlaceholder /> : preview}</div>}
                {resizable && (
                    <PanelResizeHandle
                        rootRef={rootRef}
                        editorRef={editorRef}
                        width={panelWidth}
                        onWidthChange={onPanelWidthChange}
                        label={labels.resizeHandle}
                        slotProps={slotProps?.resizeHandle}
                        ownerState={ownerState}
                    />
                )}
                <div {...editorProps} ref={setEditorRef}>
                    {loading ? <EditorPlaceholder variant={variant} /> : children}
                </div>
                {showsPreview && variant === "formWithPreview" && <div {...previewProps}>{loading ? <PreviewPlaceholder /> : preview}</div>}
                {showsAside && <aside {...asideProps}>{loading ? <AsidePlaceholder /> : aside}</aside>}
            </div>
        </div>
    );
});

/** How far an arrow key moves the resize handle, in pixels. */
const resizeStep = 24;

/** The length tokens in pixels. An element takes them as its width, because the browser returns a custom property unresolved, e.g. `20rem`. */
function measureTokens<Token extends string>(root: HTMLElement, tokens: Token[]) {
    const probe = document.createElement("div");
    probe.style.cssText = "position: absolute; visibility: hidden; box-sizing: content-box;";
    root.append(probe);
    const widths = tokens.map((token) => {
        probe.style.width = `var(${token})`;
        return [token, Number.parseFloat(getComputedStyle(probe).width) || 0] as const;
    });
    probe.remove();
    return Object.fromEntries(widths) as Record<Token, number>;
}

/** The widths the editor panel can take: between its smallest and largest width, and narrow enough for the preview's smallest width. */
function measureBounds(root: HTMLElement, editor: HTMLElement) {
    const {
        "--dextinity-edit-layout-panel-min-width": min,
        "--dextinity-edit-layout-panel-max-width": max,
        "--dextinity-edit-layout-preview-min-width": previewMin,
    } = measureTokens(root, [
        "--dextinity-edit-layout-panel-min-width",
        "--dextinity-edit-layout-panel-max-width",
        "--dextinity-edit-layout-preview-min-width",
    ]);
    const body = editor.parentElement ?? root;
    const gap = Number.parseFloat(getComputedStyle(body).columnGap) || 0;
    const room = body.getBoundingClientRect().width - gap - previewMin;
    return { min, max: Math.max(min, Math.min(max, room)) };
}

interface PanelResizeHandleProps {
    rootRef: RefObject<HTMLDivElement | null>;
    editorRef: RefObject<HTMLDivElement | null>;
    width: number | undefined;
    onWidthChange: (width: number | undefined) => void;
    label: string;
    slotProps: EditLayoutSlotProps["resizeHandle"];
    ownerState: EditLayoutOwnerState;
}

function PanelResizeHandle({ rootRef, editorRef, width, onWidthChange, label, slotProps, ownerState }: PanelResizeHandleProps) {
    const drag = useRef<{ startX: number; startWidth: number; direction: number } | null>(null);
    const [shownWidth, setShownWidth] = useState<number>();
    const [shownBounds, setShownBounds] = useState<{ min: number; max: number }>();

    useEffect(() => {
        const root = rootRef.current;
        const editor = editorRef.current;
        if (root == null || editor == null || typeof ResizeObserver === "undefined") {
            return;
        }
        const observer = new ResizeObserver(() => {
            setShownWidth(Math.round(editor.getBoundingClientRect().width));
            setShownBounds(measureBounds(root, editor));
        });
        observer.observe(editor);
        observer.observe(root);
        return () => observer.disconnect();
    }, [rootRef, editorRef]);

    function bounds() {
        return rootRef.current != null && editorRef.current != null ? measureBounds(rootRef.current, editorRef.current) : { min: 0, max: Infinity };
    }

    function change(next: number) {
        const { min, max } = bounds();
        onWidthChange(Math.round(Math.min(max, Math.max(min, next))));
    }

    function currentWidth() {
        return editorRef.current?.getBoundingClientRect().width ?? width ?? 0;
    }

    function onPointerDown(event: PointerEvent<HTMLDivElement>) {
        // Only the main button drags, so a right click opens the context menu without resizing
        if (event.button !== 0) {
            return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        // The panel is at the inline end, so the handle widens it when it moves towards the inline start
        const direction = rootRef.current != null && getComputedStyle(rootRef.current).direction === "rtl" ? 1 : -1;
        drag.current = { startX: event.clientX, startWidth: currentWidth(), direction };
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            const { startX, startWidth, direction } = drag.current;
            change(startWidth + direction * (event.clientX - startX));
        }
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const isRtl = rootRef.current != null && getComputedStyle(rootRef.current).direction === "rtl";
        const towardsStart = isRtl ? "ArrowRight" : "ArrowLeft";
        const towardsEnd = isRtl ? "ArrowLeft" : "ArrowRight";
        const { min, max } = bounds();
        const changes: Record<string, number> = {
            [towardsStart]: currentWidth() + resizeStep,
            [towardsEnd]: currentWidth() - resizeStep,
            Home: max,
            End: min,
        };
        if (event.key in changes) {
            event.preventDefault();
            change(changes[event.key]);
        }
    }

    const handleProps = resolveSlotProps<EditLayoutOwnerState, "div", "div">({
        ownProps: {
            className: styles.resizeHandle,
            role: "separator",
            tabIndex: 0,
            "aria-orientation": "vertical",
            "aria-label": label,
            "aria-valuenow": shownWidth ?? width,
            "aria-valuemin": shownBounds?.min,
            "aria-valuemax": shownBounds?.max,
            onPointerDown,
            onPointerMove,
            onPointerUp: () => (drag.current = null),
            onPointerCancel: () => (drag.current = null),
            onDoubleClick: () => onWidthChange(undefined),
            onKeyDown,
        },
        slotProps,
        ownerState,
    });

    return <div {...handleProps} />;
}

function PreviewPlaceholder() {
    return (
        <div className={styles.previewPlaceholder}>
            <Skeleton variant="block" />
        </div>
    );
}

function EditorPlaceholder({ variant }: { variant: EditLayoutVariant }) {
    const fieldCount = variant === "page" ? 0 : variant === "formWithBlocks" ? 2 : 4;
    const blocks = variant === "page" || variant === "formWithBlocks";
    return (
        <Panel>
            <div className={styles.editorPlaceholder}>
                <Skeleton width="45%" />
                <div className={styles.tabsPlaceholder}>
                    <Skeleton width={56} />
                    <Skeleton width={40} />
                    <Skeleton width={64} />
                </div>
                {keysByContent(Array.from({ length: fieldCount }, () => "field")).map((fieldKey) => (
                    <div key={fieldKey} className={styles.fieldPlaceholder}>
                        <Skeleton width="28%" />
                        <Skeleton variant="tile" />
                    </div>
                ))}
                {blocks && <Skeleton variant="tile" count={variant === "page" ? 5 : 3} className={styles.blocksPlaceholder} />}
            </div>
        </Panel>
    );
}

function AsidePlaceholder() {
    return (
        <Panel>
            <Skeleton count={4} />
        </Panel>
    );
}
