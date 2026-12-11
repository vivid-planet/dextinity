import { Markdown } from "@storybook/addon-docs/blocks";

import { ComponentDocsLink } from "./ComponentDocsLink";
import styles from "./DocsTable.module.scss";
import { type SlotDefinition, type SlotElement, slotTextOf } from "./slotDefinition";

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
                            <td>{slot.element && <SlotElementName element={slot.element} />}</td>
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

function SlotElementName({ element }: { element: SlotElement }) {
    switch (element.kind) {
        case "htmlElement":
            return <Markdown>{`\`${element.name}\``}</Markdown>;
        case "component":
            return <ComponentDocsLink component={element.name} docsId={element.docsId} />;
        case "baseUiPart":
            return (
                <>
                    Base UI{" "}
                    <a href={element.docsUrl} target="_blank" rel="noreferrer">
                        {element.name}
                    </a>
                </>
            );
        case "text":
            return <Markdown>{element.markdown}</Markdown>;
    }
}
