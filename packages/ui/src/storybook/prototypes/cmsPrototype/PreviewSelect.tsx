import type { ReactNode } from "react";

import { Select } from "../../../components/select/Select";
import styles from "./cmsPrototype.module.scss";

export interface PreviewSelectOption {
    value: string;
    label: string;
    /** What the value looks like. */
    sample: ReactNode;
    group?: string;
}

/** A choice that shows what each value looks like, in the menu and, smaller, in the field. */
export function PreviewSelect({
    name,
    value,
    onChange,
    options,
    isInverted = false,
}: {
    name: string;
    value: string;
    onChange: (value: string) => void;
    options: PreviewSelectOption[];
    /** Shows the samples on a dark background. */
    isInverted?: boolean;
}) {
    return (
        <Select
            name={name}
            value={value}
            onChange={(next) => next != null && onChange(next)}
            options={options.map(({ value: optionValue, label, sample, group }) => ({
                value: optionValue,
                textValue: label,
                group,
                label: (
                    <span className={styles.previewOption}>
                        <span className={styles.optionSample} data-inverted={isInverted ? "" : undefined} aria-hidden>
                            {sample}
                        </span>
                        {label}
                    </span>
                ),
            }))}
        />
    );
}
