import { clsx } from "clsx";
import {
    type CSSProperties,
    forwardRef,
    type HTMLAttributes,
    type ReactNode,
    type SyntheticEvent,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { Icon } from "../icon/Icon";
import { SegmentedControl } from "../segmentedControl/SegmentedControl";
import { Spinner } from "../spinner/Spinner";
import styles from "./DevicePreview.module.scss";

/** A device the page can be previewed at; `responsive` fills the available space. */
export type DevicePreviewDevice = "responsive" | "desktop" | "tablet" | "mobile";

export interface DevicePreviewLabels {
    /** The accessible name of the device switch. */
    device: string;
    /** The accessible name of the option that fills the available space. */
    responsive: string;
    /** The accessible name of the desktop option. */
    desktop: string;
    /** The accessible name of the tablet option. */
    tablet: string;
    /** The accessible name of the phone option. */
    mobile: string;
    /** The accessible name of the `iframe` that shows the page from `src`. */
    frame: string;
    /** The accessible name of the spinner while the page loads. */
    loading: string;
    /** The size the page is laid out at, and its scale when it is shown smaller, next to the address. */
    size: (size: { width: number; height?: number; scale: number }) => string;
}

const defaultLabels: DevicePreviewLabels = {
    device: "Device",
    responsive: "Responsive",
    desktop: "Desktop",
    tablet: "Tablet",
    mobile: "Phone",
    frame: "Page preview",
    loading: "Loading preview",
    size: ({ width, height, scale }) =>
        `${height != null ? `${width} × ${height}` : `${width} px`}${scale < 1 ? ` · ${Math.round(scale * 100)} %` : ""}`,
};

/** The size in CSS pixels a device lays the page out at, or `fill` for the available space. */
export type DevicePreviewSize = { width: number; height: number } | "fill";

const defaultDevices: DevicePreviewDevice[] = ["responsive", "desktop", "tablet", "mobile"];

const defaultDeviceSizes: Record<DevicePreviewDevice, DevicePreviewSize> = {
    responsive: "fill",
    desktop: { width: 1440, height: 900 },
    tablet: { width: 820, height: 1180 },
    mobile: { width: 390, height: 844 },
};

const deviceIcons = { responsive: "devices", desktop: "device-desktop", tablet: "device-tablet", mobile: "device-phone" } as const;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type DevicePreviewOwnerState = {
    device: DevicePreviewDevice;
    /** The page fills the available space instead of being laid out at a fixed size in a device frame. */
    fill: boolean;
    /** The page is shown in the built-in `iframe`, from `src`. */
    iframe: boolean;
    loading: boolean;
};

export interface DevicePreviewSlotProps {
    /** Props for the `toolbar` slot, the bar with the device switch, the address, and the actions. */
    toolbar?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `address` slot, the field with the URL and the size. */
    address?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `url` slot, the address. */
    url?: SlotPropsValue<DevicePreviewOwnerState, "span">;
    /** Props for the `size` slot, the size the page is laid out at and its scale. */
    size?: SlotPropsValue<DevicePreviewOwnerState, "span">;
    /** Props for the `viewport` slot, the area the device is centered in. */
    viewport?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `device` slot, the device frame around the screen: a browser window, a tablet, or a phone. */
    device?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `frame` slot, the device's screen that shows the content. */
    frame?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `iframe` slot, which shows the page from `src`, e.g. a `ref` to talk to the page with `postMessage`. */
    iframe?: SlotPropsValue<DevicePreviewOwnerState, "iframe">;
    /** Props for the `overlay` slot, the layer above the page that holds `overlay`. */
    overlay?: SlotPropsValue<DevicePreviewOwnerState, "div">;
    /** Props for the `loadingOverlay` slot, which covers the frame while the page loads. */
    loadingOverlay?: SlotPropsValue<DevicePreviewOwnerState, "div">;
}

export interface DevicePreviewProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The address of the previewed page, shown above it. */
    url: string;
    /** The device whose width the page is shown at. */
    device: DevicePreviewDevice;
    /** Called with the device chosen in the switch. */
    onDeviceChange: (device: DevicePreviewDevice) => void;
    /**
     * The devices offered in the switch, in this order.
     *
     * @defaultValue `["responsive", "desktop", "tablet", "mobile"]`
     */
    devices?: DevicePreviewDevice[];
    /**
     * The address of the page to show in a built-in `iframe` that fills the frame and scrolls itself. The frame shows a spinner until
     * the page has loaded.
     */
    src?: string;
    /**
     * Shows the spinner over the frame, e.g. until the page in the `iframe` is ready to receive content. Without it, the spinner shows
     * while the page from `src` loads.
     */
    loading?: boolean;
    /** Replaces the spinner shown while loading. */
    loadingIndicator?: ReactNode;
    /**
     * A layer above the page, e.g. outlines of the hovered and the selected block. It has the page's size and scale, so positions
     * reported by the page apply unchanged, and lets clicks through to the page.
     */
    overlay?: ReactNode;
    /**
     * The size in CSS pixels each device lays the page out at, or `fill` to use the available space at full scale. A device with a
     * size is shown in its frame and scaled down to fit, instead of reflowing the page.
     *
     * @defaultValue `{ responsive: "fill", desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, mobile: { width: 390, height: 844 } }`
     */
    deviceSizes?: Partial<Record<DevicePreviewDevice, DevicePreviewSize>>;
    /** Actions before the device switch, e.g. a button that opens a sidebar next to the preview. */
    startActions?: ReactNode;
    /** Further actions at the end of the toolbar, e.g. opening the page in a new tab. */
    actions?: ReactNode;
    /** The built-in texts. */
    labels?: Partial<DevicePreviewLabels>;
    /** The previewed page, e.g. the rendered blocks. It is laid out at the device's width. Leave it out when using `src`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: DevicePreviewSlotProps;
}

/**
 * The preview of a website page with a device switch. `responsive` fills the available space; the other devices lay the page out at a
 * typical size, show it in a browser window, a tablet, or a phone, and scale it down to fit.
 */
export const DevicePreview = forwardRef<HTMLDivElement, DevicePreviewProps>(function DevicePreview(
    {
        url,
        device,
        onDeviceChange,
        devices = defaultDevices,
        children,
        src,
        loading: loadingProp,
        loadingIndicator,
        overlay,
        deviceSizes: deviceSizesProp,
        startActions,
        actions,
        labels: labelsProp,
        className,
        slotProps,
        ...restProps
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const deviceSizes = { ...defaultDeviceSizes, ...deviceSizesProp };
    const stageRef = useRef<HTMLDivElement>(null);
    const deviceRef = useRef<HTMLDivElement>(null);
    const [available, setAvailable] = useState<{ width: number; height: number }>();
    const [frameInset, setFrameInset] = useState({ inline: 0, block: 0 });
    const [loadedSrc, setLoadedSrc] = useState<string>();
    const size = deviceSizes[device];
    const ownerState: DevicePreviewOwnerState = {
        device,
        fill: size === "fill",
        iframe: src != null,
        loading: loadingProp ?? (src != null && loadedSrc !== src),
    };

    useEffect(() => {
        const stage = stageRef.current;
        if (stage == null || typeof ResizeObserver === "undefined") {
            return;
        }
        const observer = new ResizeObserver(([entry]) => {
            setAvailable({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    // The frame's bezel comes from the theme, so it is measured to fit the screen into the remaining space
    useLayoutEffect(() => {
        const element = deviceRef.current;
        if (element == null) {
            return;
        }
        const style = getComputedStyle(element);
        const inline = parseFloat(style.paddingInlineStart) + parseFloat(style.paddingInlineEnd);
        const block = parseFloat(style.paddingBlockStart) + parseFloat(style.paddingBlockEnd);
        setFrameInset((previous) => (previous.inline === inline && previous.block === block ? previous : { inline, block }));
    }, [device, ownerState.fill]);

    const layoutSize =
        size === "fill" ? (available != null ? { width: Math.round(available.width), height: Math.round(available.height) } : undefined) : size;
    const scale =
        size !== "fill" && available != null && available.width > 0
            ? Math.min(1, (available.width - frameInset.inline) / size.width, (available.height - frameInset.block) / size.height)
            : 1;
    const frameStyle: CSSProperties = size === "fill" ? {} : { inlineSize: size.width * scale, blockSize: size.height * scale };
    const contentStyle: CSSProperties = {
        inlineSize: size === "fill" ? "100%" : size.width,
        blockSize: size === "fill" ? "100%" : size.height,
        transform: scale < 1 ? `scale(${scale})` : undefined,
        "--dextinity-device-preview-scale": scale,
    };

    const toolbarProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const addressProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.address },
        slotProps: slotProps?.address,
        ownerState,
    });
    const urlProps = resolveSlotProps<DevicePreviewOwnerState, "span", "span">({
        ownProps: { className: styles.url, title: url },
        slotProps: slotProps?.url,
        ownerState,
    });
    const sizeProps = resolveSlotProps<DevicePreviewOwnerState, "span", "span">({
        ownProps: { className: styles.size },
        slotProps: slotProps?.size,
        ownerState,
    });
    const viewportProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.viewport },
        slotProps: slotProps?.viewport,
        ownerState,
    });
    const deviceProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.device },
        slotProps: slotProps?.device,
        ownerState,
    });
    const setDeviceRef = useMergedRef(deviceRef, deviceProps.ref);
    const frameProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.frame, style: frameStyle, "aria-busy": ownerState.loading || undefined },
        slotProps: slotProps?.frame,
        ownerState,
    });
    const iframeProps = resolveSlotProps<DevicePreviewOwnerState, "iframe", "iframe">({
        ownProps: {
            className: styles.iframe,
            src,
            title: labels.frame,
            onLoad: (event: SyntheticEvent<HTMLIFrameElement>) => setLoadedSrc(event.currentTarget.getAttribute("src") ?? undefined),
        },
        slotProps: slotProps?.iframe,
        ownerState,
    });
    const overlayProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.overlay },
        slotProps: slotProps?.overlay,
        ownerState,
    });
    const loadingOverlayProps = resolveSlotProps<DevicePreviewOwnerState, "div", "div">({
        ownProps: { className: styles.loadingOverlay },
        slotProps: slotProps?.loadingOverlay,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-device={ownerState.device}
            data-fill={ownerState.fill ? "" : undefined}
            data-iframe={ownerState.iframe ? "" : undefined}
            data-loading={ownerState.loading ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <div {...toolbarProps}>
                {startActions != null && <span className={styles.actions}>{startActions}</span>}
                <SegmentedControl<DevicePreviewDevice>
                    size="small"
                    aria-label={labels.device}
                    value={ownerState.device}
                    onChange={onDeviceChange}
                    options={devices.map((option) => ({
                        value: option,
                        icon: <Icon name={deviceIcons[option]} />,
                        "aria-label": labels[option],
                    }))}
                />
                <div {...addressProps}>
                    <span {...urlProps}>{url}</span>
                    {layoutSize != null && (
                        <span {...sizeProps}>
                            {labels.size({ width: layoutSize.width, height: ownerState.fill ? undefined : layoutSize.height, scale })}
                        </span>
                    )}
                </div>
                {actions != null && <span className={styles.actions}>{actions}</span>}
            </div>
            <div {...viewportProps}>
                <div ref={stageRef} className={styles.stage}>
                    <div {...deviceProps} ref={setDeviceRef}>
                        <div {...frameProps}>
                            <div className={styles.content} style={contentStyle}>
                                {ownerState.iframe ? <iframe {...iframeProps} /> : children}
                                {overlay != null && <div {...overlayProps}>{overlay}</div>}
                            </div>
                            {ownerState.loading && (
                                <div {...loadingOverlayProps}>{loadingIndicator ?? <Spinner size="large" aria-label={labels.loading} />}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});
