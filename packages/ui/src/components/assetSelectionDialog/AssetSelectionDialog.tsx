import { clsx } from "clsx";
import { forwardRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Button, type ButtonProps } from "../button/Button";
import { Dialog, type DialogProps } from "../dialog/Dialog";
import styles from "./AssetSelectionDialog.module.scss";

/**
 * Texts of the asset selection dialog, for translation.
 */
export interface AssetSelectionDialogLabels {
    /** The button that takes the selected asset. */
    choose: string;
    /** The button that closes the dialog without a change. */
    cancel: string;
    /** Accessible name of the close button in the corner. */
    close: string;
}

const defaultLabels: AssetSelectionDialogLabels = {
    choose: "Choose",
    cancel: "Cancel",
    close: "Close",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type AssetSelectionDialogOwnerState = {
    /** Whether the dialog has a toolbar. */
    toolbar: boolean;
    /** Whether the dialog has a path bar. */
    pathBar: boolean;
    /** Whether the choose button is disabled. */
    chooseDisabled: boolean;
};

export interface AssetSelectionDialogSlotProps {
    /** Props for the `dialog` slot, e.g. its `slotProps`. */
    dialog?: Partial<Omit<DialogProps, "open" | "onOpenChange" | "title" | "description" | "footer" | "children">>;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<AssetSelectionDialogOwnerState, "div">;
    /** Props for the `pathBar` slot. */
    pathBar?: SlotPropsValue<AssetSelectionDialogOwnerState, "div">;
    /** Props for the `content` slot, which scrolls and holds the folders and files. */
    content?: SlotPropsValue<AssetSelectionDialogOwnerState, "div">;
    /** Props for the `status` slot, at the start of the footer. */
    status?: SlotPropsValue<AssetSelectionDialogOwnerState, "div">;
    /** Props for the `cancelButton` slot. */
    cancelButton?: Partial<ButtonProps>;
    /** Props for the `chooseButton` slot. */
    chooseButton?: Partial<ButtonProps>;
}

export interface AssetSelectionDialogProps {
    /** Whether the dialog is open. */
    open: boolean;
    /** Called when Cancel, the close button, Escape, or a click on the backdrop requests to close the dialog. */
    onOpenChange: (open: boolean) => void;
    /** What to choose, as the dialog's heading, e.g. "Choose an image". */
    title: string;
    /** A sentence under the title, e.g. which kinds of files the field takes. */
    description?: string;
    /** At the top: the search across all assets, the filters, and the upload, e.g. a `FilterBar`. */
    toolbar?: ReactNode;
    /** Below the toolbar: the way up and the path of the current folder, e.g. an `IconButton` and `Breadcrumbs`. */
    pathBar?: ReactNode;
    /**
     * The folders and files of the current folder or search, or an `EmptyState`. Show the files as a `role="listbox"` with an
     * `AssetThumbnail` with `role="option"` and `aria-selected` for each file, and select a file when it receives the focus. In such a
     * listbox, the arrow keys, Home, and End move the focus between the files across the rows and columns, and Enter or a double click
     * on a file chooses it. Give the selected file, or else the first, `tabIndex={0}` and the others `tabIndex={-1}`, so the listbox is
     * one stop of the Tab key. Wrap the content in a `Dropzone` with `overlay` to upload files dropped onto it.
     */
    children?: ReactNode;
    /** At the start of the footer: what is selected, e.g. the file's name and size. */
    status?: ReactNode;
    /** Called when the user chooses the selected asset: with the choose button, Enter, or a double click on a file. */
    onChoose: () => void;
    /**
     * Prevents choosing, e.g. while no file is selected.
     *
     * @defaultValue `false`
     */
    chooseDisabled?: boolean;
    /** The built-in texts. */
    labels?: Partial<AssetSelectionDialogLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: AssetSelectionDialogSlotProps;
}

function getListboxOptions(listbox: Element) {
    return Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]')).filter(
        (option) => option.closest('[role="listbox"]') === listbox && option.getAttribute("aria-disabled") !== "true",
    );
}

/** The option in the row above or below whose center is closest to the current option's center. */
function getOptionInNextRow(options: HTMLElement[], current: HTMLElement, direction: 1 | -1) {
    const currentRect = current.getBoundingClientRect();
    const candidates = options
        .map((option) => ({ option, rect: option.getBoundingClientRect() }))
        .filter(({ rect }) => (direction === 1 ? rect.top > currentRect.top + 1 : rect.top < currentRect.top - 1));
    if (candidates.length === 0) {
        return undefined;
    }
    const rowTop = direction === 1 ? Math.min(...candidates.map(({ rect }) => rect.top)) : Math.max(...candidates.map(({ rect }) => rect.top));
    const center = currentRect.left + currentRect.width / 2;
    const distance = (rect: DOMRect) => Math.abs(rect.left + rect.width / 2 - center);
    return candidates
        .filter(({ rect }) => Math.abs(rect.top - rowTop) < 1)
        .reduce((closest, candidate) => (distance(candidate.rect) < distance(closest.rect) ? candidate : closest)).option;
}

function getTargetOption(event: KeyboardEvent | MouseEvent) {
    if (!(event.target instanceof Element)) {
        return null;
    }
    const option = event.target.closest<HTMLElement>('[role="option"]');
    const listbox = option?.closest('[role="listbox"]');
    if (option == null || listbox == null || !event.currentTarget.contains(listbox) || option.getAttribute("aria-disabled") === "true") {
        return null;
    }
    return { option, listbox };
}

/**
 * Chooses a file from the assets for a field, e.g. the image of a page block: a dialog with the search, the filters, and the upload,
 * the path of the current folder, the folders and files, and what is selected next to Cancel and Choose. Pair it with a `Picker` that
 * shows the chosen file.
 */
export const AssetSelectionDialog = forwardRef<HTMLDivElement, AssetSelectionDialogProps>(function AssetSelectionDialog(
    {
        open,
        onOpenChange,
        title,
        description,
        toolbar,
        pathBar,
        children,
        status,
        onChoose,
        chooseDisabled = false,
        labels: labelsProp,
        className,
        slotProps,
    },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: AssetSelectionDialogOwnerState = {
        toolbar: toolbar != null,
        pathBar: pathBar != null,
        chooseDisabled,
    };

    const toolbarProps = resolveSlotProps<AssetSelectionDialogOwnerState, "div", "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const pathBarProps = resolveSlotProps<AssetSelectionDialogOwnerState, "div", "div">({
        ownProps: { className: styles.pathBar },
        slotProps: slotProps?.pathBar,
        ownerState,
    });
    const contentProps = resolveSlotProps<AssetSelectionDialogOwnerState, "div", "div">({
        ownProps: {
            className: styles.content,
            onKeyDown: (event) => {
                const target = getTargetOption(event);
                if (target == null || event.target !== target.option || event.altKey || event.ctrlKey || event.metaKey) {
                    return;
                }
                if (event.key === "Enter") {
                    event.preventDefault();
                    if (!ownerState.chooseDisabled) {
                        onChoose();
                    }
                    return;
                }
                const options = getListboxOptions(target.listbox);
                const index = options.indexOf(target.option);
                const rtl = getComputedStyle(target.listbox).direction === "rtl";
                let next: HTMLElement | undefined;
                switch (event.key) {
                    case "ArrowRight":
                        next = options[index + (rtl ? -1 : 1)];
                        break;
                    case "ArrowLeft":
                        next = options[index + (rtl ? 1 : -1)];
                        break;
                    case "ArrowDown":
                        next = getOptionInNextRow(options, target.option, 1);
                        break;
                    case "ArrowUp":
                        next = getOptionInNextRow(options, target.option, -1);
                        break;
                    case "Home":
                        next = options[0];
                        break;
                    case "End":
                        next = options.at(-1);
                        break;
                    default:
                        return;
                }
                event.preventDefault();
                next?.focus();
            },
            onDoubleClick: (event) => {
                if (getTargetOption(event) != null && !ownerState.chooseDisabled) {
                    onChoose();
                }
            },
        },
        slotProps: slotProps?.content,
        ownerState,
    });
    const statusProps = resolveSlotProps<AssetSelectionDialogOwnerState, "div", "div">({
        ownProps: { className: styles.status },
        slotProps: slotProps?.status,
        ownerState,
    });

    return (
        <Dialog
            size="large"
            {...slotProps?.dialog}
            ref={ref}
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={description}
            labels={{ close: labels.close }}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            data-pathbar={ownerState.pathBar ? "" : undefined}
            data-choosedisabled={ownerState.chooseDisabled ? "" : undefined}
            className={clsx(styles.root, slotProps?.dialog?.className, className)}
            footer={
                <>
                    <div {...statusProps}>{status}</div>
                    <Button
                        variant="text"
                        color="secondary"
                        {...slotProps?.cancelButton}
                        onClick={(event) => {
                            slotProps?.cancelButton?.onClick?.(event);
                            onOpenChange(false);
                        }}
                    >
                        {labels.cancel}
                    </Button>
                    <Button
                        disabled={ownerState.chooseDisabled}
                        {...slotProps?.chooseButton}
                        onClick={(event) => {
                            slotProps?.chooseButton?.onClick?.(event);
                            onChoose();
                        }}
                    >
                        {labels.choose}
                    </Button>
                </>
            }
        >
            <div className={styles.frame}>
                {toolbar != null && <div {...toolbarProps}>{toolbar}</div>}
                {pathBar != null && <div {...pathBarProps}>{pathBar}</div>}
                <div {...contentProps}>{children}</div>
            </div>
        </Dialog>
    );
});
