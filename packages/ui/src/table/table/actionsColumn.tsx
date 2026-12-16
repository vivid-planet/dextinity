import styles from "./Table.module.scss";

export interface ActionsColumnLabels {
    title: string;
}

const defaultLabels: ActionsColumnLabels = {
    title: "Actions",
};

export interface ActionsColumnOptions {
    /** The built-in texts. */
    labels?: Partial<ActionsColumnLabels>;
}

/**
 * Returns a column definition for the `TableActionsCell` of each row, without `cell`. The column is as wide as the cell's button, and
 * its title is read only by screen readers. Add the `cell`:
 *
 * ```tsx
 * columnHelper.display({
 *     ...actionsColumn(),
 *     cell: ({ row }) => <JobAdActionsCell jobAd={row.original} />,
 * });
 * ```
 */
export function actionsColumn({ labels: labelsProp }: ActionsColumnOptions = {}) {
    const labels = { ...defaultLabels, ...labelsProp };
    return {
        id: "actions",
        enableHiding: false,
        header: () => <span className={styles.hiddenTitle}>{labels.title}</span>,
        meta: { rendersOwnCell: true, width: "var(--dextinity-table-root-actions-column-width)" },
    };
}
