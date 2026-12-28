import {
    type ComponentsOverrides,
    css,
    FormControl,
    inputBaseClasses,
    MenuItem,
    Select,
    type SelectChangeEvent,
    selectClasses,
    type Theme,
    useThemeProps,
} from "@mui/material";
import { grey as muiGreyPalette } from "@mui/material/colors";
import { type PropsWithChildren, type ReactNode, useContext } from "react";

import { createComponentSlot } from "../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../helpers/ThemedComponentBaseProps";
import { ToolbarDisabledContext } from "./ToolbarDisabledContext";

export type TipTapRichTextEditorToolbarClassKey = "root" | "disabled";

export interface TipTapRichTextEditorToolbarProps extends PropsWithChildren<ThemedComponentBaseProps<{ root: "div" }>> {
    /**
     * Disables every `TipTapRichTextEditorToolbarButton` and `TipTapRichTextEditorToolbarSelect` in the toolbar.
     */
    disabled?: boolean;
}

/**
 * The toolbar of `TipTapRichTextEditor`, to build a toolbar for an editor of your own from
 * `TipTapRichTextEditorToolbarGroup`, `TipTapRichTextEditorToolbarButton` and `TipTapRichTextEditorToolbarSelect`.
 */
export function TipTapRichTextEditorToolbar(inProps: TipTapRichTextEditorToolbarProps) {
    const {
        disabled = false,
        children,
        slotProps,
        ...restProps
    } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditorToolbar" });
    const ownerState: ToolbarOwnerState = { disabled };

    return (
        <ToolbarDisabledContext.Provider value={disabled}>
            <Toolbar ownerState={ownerState} {...slotProps?.root} {...restProps}>
                {children}
            </Toolbar>
        </ToolbarDisabledContext.Provider>
    );
}

export type TipTapRichTextEditorToolbarGroupClassKey = "root";

export type TipTapRichTextEditorToolbarGroupProps = PropsWithChildren<ThemedComponentBaseProps<{ root: "div" }>>;

/**
 * A group of the toolbar, separated from the next one by a line.
 */
export function TipTapRichTextEditorToolbarGroup(inProps: TipTapRichTextEditorToolbarGroupProps) {
    const { children, slotProps, ...restProps } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditorToolbarGroup" });

    return (
        <ToolbarGroup {...slotProps?.root} {...restProps}>
            {children}
        </ToolbarGroup>
    );
}

export type TipTapRichTextEditorToolbarSelectClassKey = "root" | "disabled";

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
 * A select in the toolbar, e.g. for the type of a text block.
 */
export function TipTapRichTextEditorToolbarSelect(inProps: TipTapRichTextEditorToolbarSelectProps) {
    const {
        value,
        options,
        onChange,
        ariaLabel,
        disabled: selectDisabled,
        slotProps,
        ...restProps
    } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditorToolbarSelect" });
    const isToolbarDisabled = useContext(ToolbarDisabledContext);
    const disabled = selectDisabled || isToolbarDisabled;
    const ownerState: ToolbarSelectOwnerState = { disabled };

    return (
        <ToolbarSelect ownerState={ownerState} {...slotProps?.root} {...restProps}>
            <Select
                value={value}
                inputProps={{ "aria-label": ariaLabel }}
                disabled={disabled}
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

type ToolbarOwnerState = { disabled: boolean };

type ToolbarSelectOwnerState = { disabled: boolean };

const Toolbar = createComponentSlot("div")<TipTapRichTextEditorToolbarClassKey, ToolbarOwnerState>({
    componentName: "TipTapRichTextEditorToolbar",
    slotName: "root",
    classesResolver(ownerState) {
        return [ownerState.disabled && "disabled"];
    },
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

const ToolbarGroup = createComponentSlot("div")<TipTapRichTextEditorToolbarGroupClassKey>({
    componentName: "TipTapRichTextEditorToolbarGroup",
    slotName: "root",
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

const ToolbarSelect = createComponentSlot(FormControl)<TipTapRichTextEditorToolbarSelectClassKey, ToolbarSelectOwnerState>({
    componentName: "TipTapRichTextEditorToolbarSelect",
    slotName: "root",
    classesResolver(ownerState) {
        return [ownerState.disabled && "disabled"];
    },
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

declare module "@mui/material/styles" {
    interface ComponentsPropsList {
        DextinityAdminTipTapRichTextEditorToolbar: TipTapRichTextEditorToolbarProps;
        DextinityAdminTipTapRichTextEditorToolbarGroup: TipTapRichTextEditorToolbarGroupProps;
        DextinityAdminTipTapRichTextEditorToolbarSelect: TipTapRichTextEditorToolbarSelectProps;
    }

    interface ComponentNameToClassKey {
        DextinityAdminTipTapRichTextEditorToolbar: TipTapRichTextEditorToolbarClassKey;
        DextinityAdminTipTapRichTextEditorToolbarGroup: TipTapRichTextEditorToolbarGroupClassKey;
        DextinityAdminTipTapRichTextEditorToolbarSelect: TipTapRichTextEditorToolbarSelectClassKey;
    }

    interface Components {
        DextinityAdminTipTapRichTextEditorToolbar?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminTipTapRichTextEditorToolbar"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminTipTapRichTextEditorToolbar"];
        };
        DextinityAdminTipTapRichTextEditorToolbarGroup?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminTipTapRichTextEditorToolbarGroup"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminTipTapRichTextEditorToolbarGroup"];
        };
        DextinityAdminTipTapRichTextEditorToolbarSelect?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminTipTapRichTextEditorToolbarSelect"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminTipTapRichTextEditorToolbarSelect"];
        };
    }
}
