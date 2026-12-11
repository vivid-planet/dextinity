import { clsx } from "clsx";
import {
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
    type RefAttributes,
    type RefObject,
    useEffect,
    useRef,
    useState,
} from "react";

import { keysByContent } from "../../utils/keysByContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { Panel } from "../panel/Panel";
import { Skeleton } from "../skeleton/Skeleton";
import styles from "./EditLayout.module.scss";

/** How the editor and the preview share an edit page. */
export type EditLayoutVariant = "page" | "form" | "formWithPreview" | "formWithBlocks";
/** The pane of an edit page shown in narrow layouts. */
export type EditLayoutPane = "editor" | "preview";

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
    /** Whether the sticky header is currently held in place, with the page scrolling behind it. */
    headerStuck: boolean;
};

interface EditLayoutSlots<
    Header extends ElementType,
    PaneSwitch extends ElementType,
    Body extends ElementType,
    Editor extends ElementType,
    Preview extends ElementType,
    Aside extends ElementType,
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `paneSwitch` slot.
     *
     * @defaultValue `div`
     */
    paneSwitch?: PaneSwitch;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue `div`
     */
    body?: Body;
    /**
     * Element for the `editor` slot.
     *
     * @defaultValue `div`
     */
    editor?: Editor;
    /**
     * Element for the `preview` slot.
     *
     * @defaultValue `div`
     */
    preview?: Preview;
    /**
     * Element for the `aside` slot.
     *
     * @defaultValue `aside`
     */
    aside?: Aside;
}

export interface EditLayoutSlotProps<
    Header extends ElementType = "div",
    PaneSwitch extends ElementType = "div",
    Body extends ElementType = "div",
    Editor extends ElementType = "div",
    Preview extends ElementType = "div",
    Aside extends ElementType = "aside",
> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<EditLayoutOwnerState, Header>;
    /** Props for the `paneSwitch` slot. */
    paneSwitch?: SlotPropsValue<EditLayoutOwnerState, PaneSwitch>;
    /** Props for the `body` slot, which holds the panes. */
    body?: SlotPropsValue<EditLayoutOwnerState, Body>;
    /** Props for the `editor` slot. */
    editor?: SlotPropsValue<EditLayoutOwnerState, Editor>;
    /** Props for the `preview` slot. */
    preview?: SlotPropsValue<EditLayoutOwnerState, Preview>;
    /** Props for the `aside` slot. */
    aside?: SlotPropsValue<EditLayoutOwnerState, Aside>;
}

export interface EditLayoutProps<
    Header extends ElementType = "div",
    PaneSwitch extends ElementType = "div",
    Body extends ElementType = "div",
    Editor extends ElementType = "div",
    Preview extends ElementType = "div",
    Aside extends ElementType = "aside",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /**
     * How the editor and the preview share the page:
     *
     * - `page`: a page with blocks — the preview on the left, the editor panel with the tabs Blocks, SEO, and Settings on the right.
     * - `form`: structured content — the fields in sections, optionally with a side column.
     * - `formWithPreview`: the fields on the left, the preview on the right.
     * - `formWithBlocks`: the preview on the left, the fields and blocks on the right.
     *
     * @defaultValue `"form"`
     */
    variant?: EditLayoutVariant;
    /**
     * A `PageHeader` with back before the title, kind and scope, status, and the save state and Save at the end. Saving stays the only
     * primary action.
     */
    header: ReactNode;
    /** The preview, e.g. a `DevicePreview`. Shown in all variants but `form`; it fills the viewport's height and stays in view. */
    preview?: ReactNode;
    /** The side column of a `form`, e.g. status and the danger zone, as panels stacked with a gap. Stays in view while the form scrolls. */
    aside?: ReactNode;
    /** The accessible name of the side column. */
    asideLabel?: string;
    /** Switches between the editor and the preview in narrow layouts, e.g. a `SegmentedControl` bound to `pane`; hidden otherwise. */
    paneSwitch?: ReactNode;
    /**
     * The pane shown in narrow layouts, where only one of editor and preview fits.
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
    /** The editor: the panel with the blocks, or the fields in sections. Several panels stack with a gap between them. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: EditLayoutSlots<Header, PaneSwitch, Body, Editor, Preview, Aside>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: EditLayoutSlotProps<Header, PaneSwitch, Body, Editor, Preview, Aside>;
}

/**
 * The layout of an edit page: the header, then the editor next to a preview of the result. Pages always have the preview on the left and
 * the blocks on the right; structured content uses one of the three form variants.
 */
export const EditLayout: <
    Header extends ElementType = "div",
    PaneSwitch extends ElementType = "div",
    Body extends ElementType = "div",
    Editor extends ElementType = "div",
    Preview extends ElementType = "div",
    Aside extends ElementType = "aside",
>(
    props: EditLayoutProps<Header, PaneSwitch, Body, Editor, Preview, Aside> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function EditLayout<
    Header extends ElementType = "div",
    PaneSwitch extends ElementType = "div",
    Body extends ElementType = "div",
    Editor extends ElementType = "div",
    Preview extends ElementType = "div",
    Aside extends ElementType = "aside",
>(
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
        className,
        slots,
        slotProps,
        ...restProps
    }: EditLayoutProps<Header, PaneSwitch, Body, Editor, Preview, Aside>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const showsPreview = variant !== "form" && (preview != null || loading);
    const showsAside = variant === "form" && aside != null;
    const rootRef = useRef<HTMLDivElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const headerStuck = useStickyHeader(rootRef, stickyHeader);
    const ownerState: EditLayoutOwnerState = { variant, pane, preview: showsPreview, aside: showsAside, loading, stickyHeader, headerStuck };

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const PaneSwitchSlot: ElementType = slots?.paneSwitch ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";
    const EditorSlot: ElementType = slots?.editor ?? "div";
    const PreviewSlot: ElementType = slots?.preview ?? "div";
    const AsideSlot: ElementType = slots?.aside ?? "aside";

    const headerProps = resolveSlotProps<EditLayoutOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const paneSwitchProps = resolveSlotProps<EditLayoutOwnerState, PaneSwitch, "div">({
        ownProps: { className: styles.paneSwitch },
        slotProps: slotProps?.paneSwitch,
        ownerState,
    });
    const bodyProps = resolveSlotProps<EditLayoutOwnerState, Body, "div">({
        ownProps: { className: styles.body, "aria-busy": loading || undefined },
        slotProps: slotProps?.body,
        ownerState,
    });
    const editorProps = resolveSlotProps<EditLayoutOwnerState, Editor, "div">({
        ownProps: { className: styles.editor },
        slotProps: slotProps?.editor,
        ownerState,
    });
    const previewProps = resolveSlotProps<EditLayoutOwnerState, Preview, "div">({
        ownProps: { className: styles.preview },
        slotProps: slotProps?.preview,
        ownerState,
    });
    const asideProps = resolveSlotProps<EditLayoutOwnerState, Aside, "aside">({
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
            className={clsx(styles.root, className)}
        >
            <HeaderSlot {...headerProps} data-stuck={headerStuck ? "" : undefined}>
                {header}
            </HeaderSlot>
            {showsPreview && paneSwitch != null && <PaneSwitchSlot {...paneSwitchProps}>{paneSwitch}</PaneSwitchSlot>}
            <BodySlot {...bodyProps}>
                {showsPreview && variant !== "formWithPreview" && (
                    <PreviewSlot {...previewProps}>{loading ? <PreviewPlaceholder /> : preview}</PreviewSlot>
                )}
                <EditorSlot {...editorProps}>{loading ? <EditorPlaceholder variant={variant} /> : children}</EditorSlot>
                {showsPreview && variant === "formWithPreview" && (
                    <PreviewSlot {...previewProps}>{loading ? <PreviewPlaceholder /> : preview}</PreviewSlot>
                )}
                {showsAside && <AsideSlot {...asideProps}>{loading ? <AsidePlaceholder /> : aside}</AsideSlot>}
            </BodySlot>
        </div>
    );
});

/**
 * Tells whether the sticky header is held in place, i.e. pushed down from where it sits in the layout, and keeps the header's height
 * in `--_header-block-size` on the root, so the sticky panes stop below it. Listens to scrolling in any scroll container, so it also
 * works when the page scrolls in an element instead of the window.
 */
function useStickyHeader(rootRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
    const [stuck, setStuck] = useState(false);
    useEffect(() => {
        const root = rootRef.current;
        const header = root?.firstElementChild;
        if (!enabled || root == null || !(header instanceof HTMLElement)) {
            setStuck(false);
            return;
        }
        const update = () => {
            setStuck(header.getBoundingClientRect().top - root.getBoundingClientRect().top > 0.5);
        };
        const resizeObserver =
            typeof ResizeObserver === "undefined"
                ? undefined
                : new ResizeObserver(() => {
                      root.style.setProperty("--_header-block-size", `${header.offsetHeight}px`);
                      update();
                  });
        resizeObserver?.observe(header);
        update();
        document.addEventListener("scroll", update, { capture: true, passive: true });
        window.addEventListener("resize", update);
        return () => {
            resizeObserver?.disconnect();
            root.style.removeProperty("--_header-block-size");
            document.removeEventListener("scroll", update, { capture: true });
            window.removeEventListener("resize", update);
        };
    }, [rootRef, enabled]);
    return stuck;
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
