import { type KeyboardEvent, useRef, useState } from "react";

import { Button } from "../../../components/button/Button";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { Popover } from "../../../components/popover/Popover";
import { buttonIconKeywords, buttonIcons } from "./callToActionBlock";
import styles from "./cmsPrototype.module.scss";

const noIcon = "none";
const columns = 7;

function iconLabel(name: string) {
    return name === noIcon ? "No icon" : name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, " ");
}

/** Chooses an icon from a grid with a search, instead of a long list of names. */
export function ButtonIconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");
    const searchRef = useRef<HTMLInputElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);
    const query = search.trim().toLowerCase();
    const names = [noIcon, ...Object.keys(buttonIcons)].filter((name) =>
        `${iconLabel(name)} ${buttonIconKeywords[name] ?? ""}`.toLowerCase().includes(query),
    );
    const tabStop = names.includes(value) ? value : names[0];

    function onOpenChange(open: boolean) {
        setIsOpen(open);
        setSearch("");
    }

    function choose(name: string) {
        onChange(name);
        onOpenChange(false);
    }

    function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const options = [...(gridRef.current?.querySelectorAll<HTMLElement>("[role='option']") ?? [])];
        const index = options.findIndex((option) => option === document.activeElement);
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
        if (step == null || index < 0) {
            return;
        }
        event.preventDefault();
        if (index + step < 0) {
            searchRef.current?.focus();
        } else {
            options[Math.min(options.length - 1, index + step)].focus();
        }
    }

    return (
        <Popover
            open={isOpen}
            onOpenChange={onOpenChange}
            aria-label="Icon"
            initialFocus={searchRef}
            trigger={
                <Button
                    variant="outlined"
                    color="secondary"
                    aria-label={`Icon: ${iconLabel(value)}`}
                    startIcon={value in buttonIcons ? <Icon name={buttonIcons[value]} /> : undefined}
                >
                    {iconLabel(value)}
                </Button>
            }
        >
            <div className={styles.iconPicker}>
                <Input
                    ref={searchRef}
                    name="iconSearch"
                    aria-label="Search icons"
                    placeholder="Search icons"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "ArrowDown") {
                            event.preventDefault();
                            gridRef.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
                        } else if (event.key === "Enter" && names.length > 0 && query !== "") {
                            event.preventDefault();
                            choose(names[0]);
                        }
                    }}
                />
                <div ref={gridRef} role="listbox" aria-label="Icons" className={styles.iconGrid} onKeyDown={onGridKeyDown}>
                    {names.map((name) => (
                        <button
                            key={name}
                            type="button"
                            role="option"
                            aria-selected={name === value}
                            aria-label={iconLabel(name)}
                            title={iconLabel(name)}
                            tabIndex={name === tabStop ? 0 : -1}
                            className={styles.iconChoice}
                            onClick={() => choose(name)}
                        >
                            <Icon name={name === noIcon ? "ban" : buttonIcons[name]} />
                        </button>
                    ))}
                </div>
                <p className={styles.iconPickerHint} role="status">
                    {names.length === 0 && `No icon found for “${search.trim()}”.`}
                </p>
            </div>
        </Popover>
    );
}
