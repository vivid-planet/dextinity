import { clsx } from "clsx";
import {
    type FocusEvent,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type KeyboardEvent,
    type ReactNode,
    type RefAttributes,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { hasRenderableContent } from "../../utils/hasRenderableContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { Field, type FieldProps } from "../field/Field";
import { Icon } from "../icon/Icon";
import styles from "./TableInlineEdit.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableInlineEditOwnerState = {
    /** The editor is shown in place of the value. */
    editing: boolean;
    /** `onSave` hasn't settled yet. */
    pending: boolean;
    /** The last save failed; the editor stays open. */
    error: boolean;
    disabled: boolean;
};

/**
 * The props that `renderEditor` passes on to its control.
 */
export interface TableInlineEditEditorProps<Value> {
    /** The value being edited: the `draft` of `TableInlineEdit`. */
    value: Value;
    /** Changes the value being edited, without saving it. */
    onChange: (value: Value) => void;
    /** The name of the control: the `label` of `TableInlineEdit`. */
    "aria-label": string;
}

export interface TableInlineEditLabels {
    /** Shown below the editor and announced when `onSave` fails. */
    saveError: string;
}

const defaultLabels: TableInlineEditLabels = {
    saveError: "The value couldn't be saved. Try again, or press Escape to discard the change.",
};

export interface TableInlineEditSlotProps {
    /** Props for the `trigger` slot, the button that shows the value and starts editing. */
    trigger?: SlotPropsValue<TableInlineEditOwnerState, "button">;
    /** Props for the `editIcon` slot, the icon next to the value that shows on hover and focus. */
    editIcon?: SlotPropsValue<TableInlineEditOwnerState, typeof Icon>;
    /** Props for the `field` slot, the `Field` around the editor, e.g. its `size`. */
    field?: Partial<Omit<FieldProps, "children" | "state" | "validationMessage" | "readOnly" | "loading">>;
}

export interface TableInlineEditProps<Value> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "onChange"> {
    /** The saved value. */
    value: Value;
    /** The value in the editor. */
    draft: Value;
    /** Called with the saved `value` when editing starts, and with each change in the editor. */
    onDraftChange: (draft: Value) => void;
    /** Whether the editor is shown in place of the value. */
    editing: boolean;
    /** Called when the user starts editing, discards the change, or `onSave` has saved it. */
    onEditingChange: (editing: boolean) => void;
    /** The saved value as shown in the cell, e.g. a formatted number. */
    children?: ReactNode;
    /** Names the value, e.g. "Salary of Senior UX Designer": the name of the editor and the description of the button that starts it. */
    label: string;
    /**
     * Returns the control that edits the value, e.g. an `Input`, `NumberInput`, `Select`, or `Combobox`. Pass the props on to it; an
     * `Input` reads its text from the change event: `onChange={(event) => props.onChange(event.target.value)}`.
     */
    renderEditor: (props: TableInlineEditEditorProps<Value>) => ReactNode;
    /**
     * Saves a changed value, on Enter or when the focus leaves the editor. While a returned promise is pending, the editor shows a
     * spinner, is read-only, and Escape doesn't close it. When the promise rejects, the editor stays open with an error. Not called when
     * the value is unchanged.
     */
    onSave: (value: Value) => void | Promise<void>;
    /**
     * Shows the value without a way to edit it.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** The built-in texts. */
    labels?: Partial<TableInlineEditLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableInlineEditSlotProps;
}

const focusableSelector = "input, textarea, select, button, [tabindex]:not([tabindex='-1']), [contenteditable='true']";

function findControl(root: HTMLElement | null, controlId: string) {
    return root?.ownerDocument.getElementById(controlId) ?? root?.querySelector<HTMLElement>(focusableSelector);
}

function hasOpenPopup(element: Element) {
    return element.matches("[aria-expanded='true']") || element.querySelector("[aria-expanded='true']") != null;
}

/**
 * The content of a table cell whose value can be edited in place. A click, Enter, or F2 on the value shows the editor; Enter or leaving
 * the editor saves the value, and Escape discards the change. The focus then returns to the value. Put it in a `TableCell`, or return
 * it from the `cell` of a column of `Table`, which holds the state of its cell:
 *
 * ```tsx
 * columnHelper.accessor("salary", {
 *     header: "Salary",
 *     meta: { align: "end" },
 *     cell: function SalaryCell({ row, getValue }) {
 *         const [editing, setEditing] = useState(false);
 *         const [draft, setDraft] = useState(getValue());
 *         return (
 *             <TableInlineEdit
 *                 value={getValue()}
 *                 draft={draft}
 *                 onDraftChange={setDraft}
 *                 editing={editing}
 *                 onEditingChange={setEditing}
 *                 label={`Salary of ${row.original.title}`}
 *                 renderEditor={(props) => <NumberInput {...props} />}
 *                 onSave={(salary) => updateJobAd({ id: row.original.id, salary })}
 *             >
 *                 {formatSalary(getValue())}
 *             </TableInlineEdit>
 *         );
 *     },
 * });
 * ```
 */
export const TableInlineEdit = forwardRef(function TableInlineEdit<Value>(
    {
        value,
        draft,
        onDraftChange,
        editing,
        onEditingChange,
        children,
        label,
        renderEditor,
        onSave,
        disabled,
        labels: labelsProp,
        className,
        slotProps,
        ...restProps
    }: TableInlineEditProps<Value>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const [pending, setPending] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const error = editing && saveFailed;
    const ownerState: TableInlineEditOwnerState = { editing, pending, error, disabled: disabled === true };

    const rootRef = useRef<HTMLDivElement>(null);
    const mergedRef = useMergedRef(rootRef, ref);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const focusTriggerAfterEditing = useRef(false);
    const blurTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);
    const mounted = useRef(true);
    const descriptionId = useId();
    const generatedControlId = useId();
    const controlId = slotProps?.field?.controlId ?? generatedControlId;
    const hasValue = hasRenderableContent(children);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            clearTimeout(blurTimeout.current);
        };
    }, []);

    useLayoutEffect(() => {
        if (editing) {
            const control = findControl(rootRef.current, controlId);
            control?.focus();
            if (control instanceof HTMLInputElement) {
                control.select();
            }
        } else if (focusTriggerAfterEditing.current) {
            focusTriggerAfterEditing.current = false;
            triggerRef.current?.focus();
        }
    }, [editing, controlId]);

    function startEditing() {
        focusTriggerAfterEditing.current = false;
        setSaveFailed(false);
        onDraftChange(value);
        onEditingChange(true);
    }

    function stopEditing({ focusTrigger }: { focusTrigger: boolean }) {
        clearTimeout(blurTimeout.current);
        focusTriggerAfterEditing.current = focusTrigger;
        setSaveFailed(false);
        onEditingChange(false);
    }

    async function save({ focusTrigger }: { focusTrigger: boolean }) {
        if (pending) {
            return;
        }
        if (Object.is(draft, value)) {
            stopEditing({ focusTrigger });
            return;
        }
        setPending(true);
        try {
            await onSave(draft);
            if (mounted.current) {
                stopEditing({ focusTrigger: focusTrigger && isFocusInEditorOrLost() });
            }
        } catch {
            if (mounted.current) {
                setSaveFailed(true);
            }
        } finally {
            if (mounted.current) {
                setPending(false);
            }
        }
    }

    function isFocusInEditorOrLost() {
        const activeElement = document.activeElement;
        return activeElement == null || activeElement === document.body || rootRef.current?.contains(activeElement) === true;
    }

    function handleEditorKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const target = event.target;
        // Keys from a portaled popup of the editor, e.g. the options of a `Select`, bubble through React's tree but belong to the popup
        if (
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            !(target instanceof Element) ||
            !rootRef.current?.contains(target) ||
            hasOpenPopup(target)
        ) {
            return;
        }
        if (event.key === "Enter" && !(target instanceof HTMLTextAreaElement)) {
            // Enter presses the additional buttons of an editor, e.g. the ones that remove a chip of a `Select`
            if (target.closest("button") != null && target !== findControl(rootRef.current, controlId)) {
                return;
            }
            event.preventDefault();
            void save({ focusTrigger: true });
        } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            if (!pending) {
                stopEditing({ focusTrigger: true });
            }
        }
    }

    function handleEditorFocus() {
        clearTimeout(blurTimeout.current);
    }

    function handleEditorBlur(event: FocusEvent<HTMLDivElement>) {
        const root = rootRef.current;
        if (root == null || (event.relatedTarget instanceof Node && root.contains(event.relatedTarget))) {
            return;
        }
        // The focus may move into a portaled popup of the editor, whose focus event then cancels the save
        blurTimeout.current = setTimeout(() => {
            if (!root.contains(document.activeElement) && !hasOpenPopup(root)) {
                void save({ focusTrigger: false });
            }
        });
    }

    const triggerProps = resolveSlotProps<TableInlineEditOwnerState, "button", "button">({
        ownProps: {
            ref: triggerRef,
            type: "button",
            className: styles.trigger,
            "aria-label": hasValue ? undefined : label,
            "aria-describedby": hasValue ? descriptionId : undefined,
            onClick: startEditing,
            onKeyDown: (event) => {
                if (event.key === "F2") {
                    event.preventDefault();
                    startEditing();
                }
            },
        },
        slotProps: slotProps?.trigger,
        ownerState,
    });
    const editIconProps = resolveSlotProps<TableInlineEditOwnerState, typeof Icon, typeof Icon>({
        ownProps: { name: "edit", className: styles.editIcon },
        slotProps: slotProps?.editIcon,
        ownerState,
    });

    function renderContent() {
        if (disabled) {
            return <span className={styles.value}>{children}</span>;
        }
        if (!editing) {
            return (
                <>
                    <button {...triggerProps}>
                        <span className={styles.value}>{children}</span>
                        <Icon {...editIconProps} />
                    </button>
                    {hasValue && (
                        <span id={descriptionId} className={styles.description}>
                            {label}
                        </span>
                    )}
                </>
            );
        }
        return (
            <Field
                size="small"
                {...slotProps?.field}
                className={clsx(styles.field, slotProps?.field?.className)}
                controlId={controlId}
                state={error ? "error" : "default"}
                validationMessage={error ? labels.saveError : undefined}
                readOnly={pending}
                loading={pending}
                aria-busy={pending ? true : undefined}
                onKeyDown={handleEditorKeyDown}
                onFocus={handleEditorFocus}
                onBlur={handleEditorBlur}
            >
                {renderEditor({ value: draft, onChange: onDraftChange, "aria-label": label })}
            </Field>
        );
    }

    return (
        <div
            {...restProps}
            ref={mergedRef}
            data-editing={ownerState.editing ? "" : undefined}
            data-pending={ownerState.pending ? "" : undefined}
            data-error={ownerState.error ? "" : undefined}
            data-disabled={ownerState.disabled ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            {renderContent()}
            <span role="status" className={styles.description}>
                {error ? labels.saveError : null}
            </span>
        </div>
    );
}) as <Value>(props: TableInlineEditProps<Value> & RefAttributes<HTMLDivElement>) => ReactNode;
