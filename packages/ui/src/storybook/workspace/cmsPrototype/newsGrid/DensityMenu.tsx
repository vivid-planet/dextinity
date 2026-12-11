import { useState } from "react";

import { Icon } from "../../../../components/icon/Icon";
import { Menu } from "../../../../components/menu/Menu";
import { MenuGroup } from "../../../../components/menu/MenuGroup";
import { MenuRadioGroup } from "../../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../../components/menu/MenuRadioItem";
import styles from "./SortMenu.module.scss";

export type TableDensity = "comfortable" | "standard" | "compact";

const densities: { value: TableDensity; label: string }[] = [
    { value: "comfortable", label: "Comfortable" },
    { value: "standard", label: "Standard" },
    { value: "compact", label: "Compact" },
];

/** How much room the rows of the table take, next to the sorting at the end of the omnibar. */
export function DensityMenu({ density, onDensityChange }: { density: TableDensity; onDensityChange: (density: TableDensity) => void }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <button type="button" className={styles.trigger} aria-label={`Row density: ${density}`}>
                    <Icon name={`density-${density}`} className={styles.chevron} />
                </button>
            }
        >
            <MenuGroup label="Rows">
                <MenuRadioGroup value={density} onChange={(value) => onDensityChange(value as TableDensity)}>
                    {densities.map((option) => (
                        <MenuRadioItem
                            key={option.value}
                            value={option.value}
                            label={option.label}
                            icon={<Icon name={`density-${option.value}`} />}
                        />
                    ))}
                </MenuRadioGroup>
            </MenuGroup>
        </Menu>
    );
}
