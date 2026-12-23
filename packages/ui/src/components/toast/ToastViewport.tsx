import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Toast, type ToastProps } from "./Toast";
import styles from "./ToastViewport.module.scss";
import type { ToastData } from "./useToasts";

type ToastViewportToastElement = ElementType<Pick<ToastProps, "role" | "message" | "color" | "icon" | "action">>;

const defaultDuration = 5000;
const defaultDurationWithAction = 8000;

const defaultLabels = {
    region: "Notifications",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ToastViewportOwnerState = Record<string, never>;

export interface ToastViewportSlots<
    List extends ElementType = "ol",
    ToastElement extends ToastViewportToastElement = JSXElementConstructor<ToastProps>,
> {
    /**
     * Element for the `list` slot.
     *
     * @defaultValue `ol`
     */
    list?: List;
    /**
     * Element for the `toast` slot.
     *
     * @defaultValue `Toast`
     */
    toast?: ToastElement;
}

export interface ToastViewportSlotProps<
    List extends ElementType = "ol",
    ToastElement extends ToastViewportToastElement = JSXElementConstructor<ToastProps>,
> {
    /** Props for the `list` slot. */
    list?: SlotPropsValue<ToastViewportOwnerState, List>;
    /** Props for every `toast` slot. */
    toast?: Partial<ComponentPropsWithRef<ToastElement>>;
}

export interface ToastViewportProps<
    List extends ElementType = "ol",
    ToastElement extends ToastViewportToastElement = JSXElementConstructor<ToastProps>,
> extends Omit<HTMLAttributes<HTMLElement>, "className" | "children"> {
    /** The toasts to show, e.g. from `useToasts`. */
    toasts: ToastData[];
    /** Called with a toast's id when its duration has passed or its action was clicked. */
    onDismiss: (id: string) => void;
    /** The accessible name of the region, so screen reader users can jump to it. */
    labels?: Partial<typeof defaultLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ToastViewportSlots<List, ToastElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ToastViewportSlotProps<List, ToastElement>;
}

interface LeavingToast {
    toast: ToastData;
    /** The toast's index in the list before it was removed, so it keeps its element while it leaves. */
    index: number;
    top: number;
}

interface ToastViewportItemProps<ToastElement extends ToastViewportToastElement> {
    toast: ToastData;
    onDismiss: (id: string) => void;
    toastSlot?: ToastElement;
    toastProps?: Partial<ComponentPropsWithRef<ToastElement>>;
    /** Set while the toast plays its exit animation after it was removed from `toasts`: the distance from the top of the list. */
    leavingTop?: number;
    onLeft: (id: string) => void;
    itemRef: (element: HTMLLIElement | null) => void;
}

function ToastViewportItem<ToastElement extends ToastViewportToastElement>({
    toast,
    onDismiss,
    toastSlot,
    toastProps,
    leavingTop,
    onLeft,
    itemRef,
}: ToastViewportItemProps<ToastElement>) {
    const ToastSlot: ElementType = toastSlot ?? Toast;
    const leaving = leavingTop != null;
    const elementRef = useRef<HTMLLIElement | null>(null);
    const onLeftRef = useRef(onLeft);
    useEffect(() => {
        onLeftRef.current = onLeft;
    }, [onLeft]);
    const [paused, setPaused] = useState(false);
    const onDismissRef = useRef(onDismiss);
    useEffect(() => {
        onDismissRef.current = onDismiss;
    }, [onDismiss]);
    const duration = toast.duration ?? (toast.action != null ? defaultDurationWithAction : defaultDuration);

    useEffect(() => {
        if (paused || leaving) {
            return;
        }
        const timeout = window.setTimeout(() => onDismissRef.current(toast.id), duration);
        return () => window.clearTimeout(timeout);
    }, [paused, leaving, duration, toast.id]);

    useEffect(() => {
        const element = elementRef.current;
        if (!leaving || element == null) {
            return;
        }
        let cancelled = false;
        // The exit transition starts with the ending style, by the next frame at the latest; the toast leaves the list once it has
        // finished
        const frame = requestAnimationFrame(() => {
            const animations = typeof element.getAnimations === "function" ? element.getAnimations() : [];
            Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
                if (!cancelled) {
                    onLeftRef.current(toast.id);
                }
            });
        });
        return () => {
            cancelled = true;
            cancelAnimationFrame(frame);
        };
    }, [leaving, toast.id]);

    return (
        <li
            ref={(element) => {
                elementRef.current = element;
                itemRef(element);
            }}
            className={styles.item}
            data-ending-style={leaving ? "" : undefined}
            style={leaving ? { insetBlockStart: leavingTop } : undefined}
            inert={leaving}
            aria-hidden={leaving || undefined}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <ToastSlot
                {...toastProps}
                role={toast.color === "error" ? "alert" : undefined}
                message={toast.message}
                color={toast.color}
                icon={toast.icon}
                action={
                    toast.action == null
                        ? undefined
                        : {
                              label: toast.action.label,
                              onClick: () => {
                                  toast.action?.onClick();
                                  onDismiss(toast.id);
                              },
                          }
                }
            />
        </li>
    );
}

/**
 * Shows toasts at the bottom of the screen and dismisses each after its duration, paused while the pointer or focus is
 * on it. Place it once per app, inside the `Theme`, and hold its toasts with `useToasts`.
 */
export const ToastViewport: <List extends ElementType = "ol", ToastElement extends ToastViewportToastElement = JSXElementConstructor<ToastProps>>(
    props: ToastViewportProps<List, ToastElement> & RefAttributes<HTMLElement>,
) => ReactNode = forwardRef(function ToastViewport<
    List extends ElementType = "ol",
    ToastElement extends ToastViewportToastElement = JSXElementConstructor<ToastProps>,
>(
    { toasts, onDismiss, labels: labelsProp, className, slots, slotProps, ...restProps }: ToastViewportProps<List, ToastElement>,
    ref: ForwardedRef<HTMLElement>,
) {
    const ownerState: ToastViewportOwnerState = {};
    const labels = { ...defaultLabels, ...labelsProp };
    const ListSlot: ElementType = slots?.list ?? "ol";
    const listProps = resolveSlotProps<ToastViewportOwnerState, List, "ol">({
        ownProps: { className: styles.list, "aria-live": "polite" },
        slotProps: slotProps?.list,
        ownerState,
    });

    // Removed toasts stay rendered at their place until their exit animation has finished
    const itemElements = useRef(new Map<string, HTMLLIElement>());
    const itemTops = useRef(new Map<string, number>());
    const [shownToasts, setShownToasts] = useState(toasts);
    const [leaving, setLeaving] = useState<LeavingToast[]>([]);
    if (toasts !== shownToasts) {
        const ids = new Set(toasts.map((toast) => toast.id));
        const removed = shownToasts
            .map((toast, index): LeavingToast => ({ toast, index, top: itemTops.current.get(toast.id) ?? 0 }))
            .filter(({ toast }) => !ids.has(toast.id));
        setShownToasts(toasts);
        setLeaving((current) => [...current.filter(({ toast }) => !ids.has(toast.id)), ...removed]);
    }

    useLayoutEffect(() => {
        for (const [id, element] of itemElements.current) {
            if (!element.hasAttribute("data-ending-style")) {
                itemTops.current.set(id, element.offsetTop);
            }
        }
    });

    const items: Array<{ toast: ToastData; leavingTop?: number }> = toasts.map((toast) => ({ toast }));
    for (const { toast, index, top } of leaving) {
        items.splice(Math.min(index, items.length), 0, { toast, leavingTop: top });
    }

    return (
        <section {...restProps} ref={ref} aria-label={labels.region} className={clsx(styles.root, className)}>
            <ListSlot {...listProps}>
                {items.map(({ toast, leavingTop }) => (
                    <ToastViewportItem
                        key={toast.id}
                        toast={toast}
                        onDismiss={onDismiss}
                        toastSlot={slots?.toast}
                        toastProps={slotProps?.toast}
                        leavingTop={leavingTop}
                        onLeft={(id) => {
                            itemTops.current.delete(id);
                            setLeaving((current) => current.filter((entry) => entry.toast.id !== id));
                        }}
                        itemRef={(element) => {
                            if (element != null) {
                                itemElements.current.set(toast.id, element);
                            } else {
                                itemElements.current.delete(toast.id);
                            }
                        }}
                    />
                ))}
            </ListSlot>
        </section>
    );
});
