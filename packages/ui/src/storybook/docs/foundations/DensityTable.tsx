import { clsx } from "clsx";
import { useLayoutEffect, useRef, useState } from "react";

import { Theme } from "../../../components/theme/Theme";
import type { ThemeDensity } from "../../../theme/types";
import { brandSetting } from "../../brand";
import { useAppliedColorScheme } from "../../colorScheme";
import { densitySetting } from "../../density";
import { DocsDemo } from "./DocsDemo";
import styles from "./Foundations.module.scss";

const densities: { density: ThemeDensity; title: string }[] = [
    { density: "comfortable", title: "Comfortable" },
    { density: "standard", title: "Standard" },
    { density: "compact", title: "Compact" },
];

const densityRows: DensityTableRow[] = [
    { token: "--dextinity-density-field-height", element: "Input" },
    { token: "--dextinity-density-control-height", element: "Button" },
    { token: "--dextinity-density-icon-button-size", element: "Icon button" },
    { token: "--dextinity-density-table-row-height", element: "Table row" },
    { token: "--dextinity-density-tree-row-height", element: "Tree row" },
    { token: "--dextinity-density-nav-item-height", element: "Navigation" },
    { token: "--dextinity-density-form-gap", element: "Form gap" },
];

export const layoutSpaceRows: DensityTableRow[] = [
    { token: "--dextinity-layout-space-related", element: "related — parts of one thing" },
    { token: "--dextinity-layout-space-items", element: "items — siblings in a row" },
    { token: "--dextinity-layout-space-group", element: "group — content of a card or panel" },
    { token: "--dextinity-layout-space-fields", element: "fields — form fields" },
    { token: "--dextinity-layout-space-block", element: "block — cards and panels" },
    { token: "--dextinity-layout-space-section", element: "section — sections of a page" },
];

// Reads the token through a length property, so a `calc()` value shows as the pixels it resolves to
function resolveLength(probe: HTMLElement, token: string) {
    probe.style.paddingInlineStart = `var(${token})`;
    const value = getComputedStyle(probe).paddingInlineStart;
    probe.style.removeProperty("padding-inline-start");
    return value;
}

interface DensityTableRow {
    token: string;
    element: string;
}

interface DensityTableProps {
    /** The tokens to compare, each with the element or use it sizes. */
    rows?: DensityTableRow[];
    /** The heading of the first column. */
    firstColumnTitle?: string;
}

/**
 * Density tokens of every level side by side, read live from the tokens; the level picked in the toolbar is highlighted.
 */
export function DensityTable({ rows = densityRows, firstColumnTitle = "Element" }: DensityTableProps) {
    const colorScheme = useAppliedColorScheme();
    const brand = brandSetting.useValue();
    const currentDensity = densitySetting.useValue();
    const probeRefs = useRef<Partial<Record<ThemeDensity, HTMLSpanElement | null>>>({});
    const [values, setValues] = useState<Partial<Record<ThemeDensity, Record<string, string>>>>({});

    useLayoutEffect(() => {
        const resolved: Partial<Record<ThemeDensity, Record<string, string>>> = {};
        for (const { density } of densities) {
            const probe = probeRefs.current[density];
            if (probe) {
                resolved[density] = Object.fromEntries(rows.map(({ token }) => [token, resolveLength(probe, token)]));
            }
        }
        setValues(resolved);
    }, [colorScheme, brand, rows]);

    return (
        <DocsDemo>
            {densities.map(({ density }) => (
                <Theme key={density} colorScheme={colorScheme} brand={brand} density={density}>
                    <span
                        hidden
                        ref={(element) => {
                            probeRefs.current[density] = element;
                        }}
                    />
                </Theme>
            ))}
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>{firstColumnTitle}</th>
                        {densities.map(({ density, title }) => (
                            <th key={density} className={clsx(density === currentDensity && styles.current)}>
                                {title}
                            </th>
                        ))}
                        <th>Token</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(({ token, element }) => (
                        <tr key={token}>
                            <td>{element}</td>
                            {densities.map(({ density }) => (
                                <td key={density} className={clsx(styles.numeric, density === currentDensity && styles.current)}>
                                    {values[density]?.[token]}
                                </td>
                            ))}
                            <td>
                                <code>{token}</code>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </DocsDemo>
    );
}
