import { Markdown } from "@storybook/addon-docs/blocks";

import styles from "./DocsTable.module.scss";
import { type SlotDefinition, slotTextOf } from "./slotDefinition";

export interface SlotTableProps {
    slots: SlotDefinition[];
}

/**
 * Lists the slots of a component: their element and what they are for.
 */
export function SlotTable({ slots }: SlotTableProps) {
    return (
        <div className={styles.wrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Slot</th>
                        <th>Element</th>
                        <th>Description</th>
                    </tr>
                </thead>
                <tbody>
                    {slots.map((slot) => (
                        <tr key={slot.name}>
                            <td>
                                <code>{slot.name}</code>
                            </td>
                            <td>{slot.element && <Markdown>{slot.element}</Markdown>}</td>
                            <td>
                                <Markdown>{slotTextOf(slot)}</Markdown>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
