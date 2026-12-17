import { css, FormControl, inputBaseClasses, MenuItem, Select, type SelectChangeEvent, selectClasses } from "@mui/material";
import { grey as muiGreyPalette } from "@mui/material/colors";
import { type PropsWithChildren, type ReactNode, useContext } from "react";

import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import type { TipTapRichTextEditorClassKey } from "./TipTapRichTextEditor";
import { ToolbarDisabledContext } from "./ToolbarDisabledContext";

export interface TipTapRichTextEditorToolbarProps extends PropsWithChildren<ThemedComponentBaseProps<{ root: "div" }>> {
    /**
     * Disables every `TipTapRichTextEditorToolbarButton` and `TipTapRichTextEditorToolbarSelect` in the toolbar.
     */
    disabled?: boolean;
}

/**
 * The toolbar of `TipTapRichTextEditor`, to build a toolbar for an editor of your own from
 * `TipTapRichTextEditorToolbarGroup`, `TipTapRichTextEditorToolbarButton` and `TipTapRichTextEditorToolbarSelect`.
 * Styled through the `toolbar` slot of `TipTapRichTextEditor`.
 */
export function TipTapRichTextEditorToolbar({ disabled = false, children, slotProps, ...restProps }: TipTapRichTextEditorToolbarProps) {
    return (
        <ToolbarDisabledContext.Provider value={disabled}>
            <Toolbar {...slotProps?.root} {...restProps}>
                {children}
            </Toolbar>
        </ToolbarDisabledContext.Provider>
    );
}

export type TipTapRichTextEditorToolbarGroupProps = PropsWithChildren<ThemedComponentBaseProps<{ root: "div" }>>;

/**
 * A group of the toolbar, separated from the next one by a line. Styled through the `toolbarGroup` slot of
 * `TipTapRichTextEditor`.
 */
export function TipTapRichTextEditorToolbarGroup({ children, slotProps, ...restProps }: TipTapRichTextEditorToolbarGroupProps) {
    return (
        <ToolbarGroup {...slotProps?.root} {...restProps}>
            {children}
        </ToolbarGroup>
    );
}

export interface TipTapRichTextEditorToolbarSelectOption {
    value: string;
    label: ReactNode;
}

export interface TipTapRichTextEditorToolbarSelectProps extends ThemedComponentBaseProps<{ root: typeof FormControl }> {
    value: string;
    options: TipTapRichTextEditorToolbarSelectOption[];
    onChange: (value: string) => void;
    ariaLabel: string;
    disabled?: boolean;
}

/**
 * A select in the toolbar, e.g. for the type of a text block. Styled through the `toolbarSelect` slot of
 * `TipTapRichTextEditor`.
 */
export function TipTapRichTextEditorToolbarSelect({
    value,
    options,
    onChange,
    ariaLabel,
    disabled: selectDisabled,
    slotProps,
    ...restProps
}: TipTapRichTextEditorToolbarSelectProps) {
    const isToolbarDisabled = useContext(ToolbarDisabledContext);

    return (
        <ToolbarSelect {...slotProps?.root} {...restProps}>
            <Select
                value={value}
                inputProps={{ "aria-label": ariaLabel }}
                disabled={selectDisabled || isToolbarDisabled}
                onChange={(event: SelectChangeEvent) => onChange(event.target.value)}
                displayEmpty
                variant="filled"
                MenuProps={{ elevation: 1 }}
            >
                {options.map((option) => (
                    <MenuItem key={option.value} value={option.value} dense>
                        {option.label}
                    </MenuItem>
                ))}
            </Select>
        </ToolbarSelect>
    );
}

const Toolbar = createComponentSlot("div")<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbar",
})(
    ({ theme }) => css`
        display: flex;
        flex-wrap: wrap;
        position: sticky;
        top: 0;
        z-index: 2;
        border-top: 1px solid ${theme.palette.grey[100]};
        background-color: ${muiGreyPalette[100]};
        padding: 0 6px;
    `,
);

const ToolbarGroup = createComponentSlot("div")<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbarGroup",
})(
    ({ theme }) => css`
        display: flex;
        align-items: center;
        flex-shrink: 0;
        flex-grow: 0;
        height: 34px;
        box-sizing: border-box;
        padding: 5px 6px 5px 0;
        margin-right: 5px;
        border-right: 1px solid ${theme.palette.grey[100]};

        &:last-child {
            margin-right: 0;
            padding-right: 0;
            border-right: none;
        }
    `,
);

const ToolbarSelect = createComponentSlot(FormControl)<TipTapRichTextEditorClassKey>({
    componentName: "TipTapRichTextEditor",
    slotName: "toolbarSelect",
})(css`
    .${inputBaseClasses.root} {
        background-color: transparent;
        height: auto;
        border: none;

        &,
        &:hover {
            &:before,
            &:after {
                border-bottom-width: 0;
            }
        }
    }

    .${selectClasses.icon} {
        top: auto;
        color: inherit;
    }

    .${selectClasses.select}.${inputBaseClasses.input} {
        min-height: 0;
        color: ${muiGreyPalette[600]};
        min-width: 180px;
        line-height: 24px;
        font-size: 14px;
        padding: 0;
    }
`);
