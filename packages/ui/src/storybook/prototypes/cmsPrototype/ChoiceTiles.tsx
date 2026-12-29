import type { CSSProperties, ReactNode } from "react";

import { RadioGroup } from "../../../components/radioGroup/RadioGroup";
import styles from "./cmsPrototype.module.scss";

/** A choice that shows what each value looks like, with its name below. */
export function ChoiceTiles({
    "aria-label": ariaLabel,
    value,
    onChange,
    options,
    minTileSize = 84,
    isInverted = false,
}: {
    "aria-label": string;
    value: string;
    onChange: (value: string) => void;
    options: readonly { value: string; label: string; sample: ReactNode }[];
    /** In px; as many tiles as fit are side by side. */
    minTileSize?: number;
    /** Shows the samples on a dark background. */
    isInverted?: boolean;
}) {
    return (
        <RadioGroup
            aria-label={ariaLabel}
            value={value}
            onChange={onChange}
            orientation="horizontal"
            className={styles.choiceTiles}
            data-inverted={isInverted ? "" : undefined}
            style={{ "--tile-size": `${minTileSize}px` } as CSSProperties}
            slotProps={{
                group: { className: styles.choiceTilesGroup },
                option: { className: styles.choiceTile },
                optionLabel: { className: styles.choiceTileLabel },
            }}
            options={options.map((option) => ({
                value: option.value,
                label: (
                    <>
                        <span className={styles.choiceSample} aria-hidden>
                            {option.sample}
                        </span>
                        {option.label}
                    </>
                ),
            }))}
        />
    );
}
