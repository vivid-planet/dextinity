import { useState } from "react";

import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Menu } from "../../../components/menu/Menu";
import { MenuRadioGroup } from "../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../components/menu/MenuRadioItem";

/** A filter with a value from a menu; its chip shows the picked value. */
export function FilterMenuChip({
    label,
    allLabel,
    options,
    value,
    onChange,
}: {
    /** What the filter narrows down, e.g. "Person". */
    label: string;
    /** The option that removes the filter, e.g. "All people". */
    allLabel: string;
    options: readonly { value: string; label: string }[];
    value: string | undefined;
    onChange: (value: string | undefined) => void;
}) {
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.value === value);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            trigger={
                <FilterChip selected={selected != null} hasMenu onClick={() => {}}>
                    {selected != null ? `${label}: ${selected.label}` : label}
                </FilterChip>
            }
        >
            <MenuRadioGroup value={value ?? ""} onChange={(next) => onChange(next === "" ? undefined : next)}>
                <MenuRadioItem value="" label={allLabel} />
                {options.map((option) => (
                    <MenuRadioItem key={option.value} value={option.value} label={option.label} />
                ))}
            </MenuRadioGroup>
        </Menu>
    );
}
