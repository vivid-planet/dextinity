import { Markdown } from "@storybook/addon-docs/blocks";

import { ComponentDocsLink } from "./ComponentDocsLink";
import styles from "./DocsTable.module.scss";
import type { OwnerStateField, OwnerStateSource } from "./ownerStateField";

export interface OwnerStateTableProps {
    fields: OwnerStateField[];
}

/**
 * Lists the fields of a component's owner state, which functions in `slotProps` receive.
 */
export function OwnerStateTable({ fields }: OwnerStateTableProps) {
    return (
        <div className={styles.wrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Description</th>
                    </tr>
                </thead>
                <tbody>
                    {fields.map((field) => (
                        <tr key={field.name}>
                            <td>
                                <code>{field.name}</code>
                            </td>
                            <td>
                                <code>{field.type}</code>
                            </td>
                            <td>
                                {field.description && <Markdown>{field.description}</Markdown>}
                                {field.from && <OwnerStateSourceNote source={field.from} />}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function OwnerStateSourceNote({ source }: { source: OwnerStateSource }) {
    return (
        <p>
            From <ComponentDocsLink component={source.component} docsId={source.docsId} />.
        </p>
    );
}
