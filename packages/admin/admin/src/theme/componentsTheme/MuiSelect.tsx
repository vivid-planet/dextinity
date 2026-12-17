import { InputBase, type InputBaseProps } from "@mui/material";
import { forwardRef } from "react";

import { mergeOverrideStyles } from "../utils/mergeOverrideStyles";
import { commonSelectDefaultProps, commonSelectStyleOverrides, getCommonIconStyleOverrides } from "./getCommonSelectTheme";
import type { GetMuiComponentTheme } from "./getComponentsTheme";

// MUI's Select passes `notched` to its input, which only `OutlinedInput` supports. `InputBase` would forward it to the DOM.
const SelectInput = forwardRef<HTMLDivElement, InputBaseProps & { notched?: boolean }>(({ notched, ...props }, ref) => (
    <InputBase {...props} ref={ref} />
));

export const getMuiSelect: GetMuiComponentTheme<"MuiSelect"> = (component, { palette }) => ({
    ...component,
    defaultProps: {
        ...commonSelectDefaultProps,
        input: <SelectInput />,
        ...component?.defaultProps,
    },
    styleOverrides: mergeOverrideStyles<"MuiSelect">(component?.styleOverrides, {
        select: commonSelectStyleOverrides,
        icon: getCommonIconStyleOverrides(palette),
    }),
});
