import { Icon } from "../../../components/icon/Icon";
import { keysByContent } from "../../../utils/keysByContent";
import { type DiffPart, diffWords, isEdit } from "./changeHistory";
import { type FieldChange, textFields } from "./historyData";
import styles from "./historyPrototype.module.scss";

function Part({ type, text }: DiffPart) {
    if (type === "same") {
        return text;
    }
    const content = text.trimEnd();
    const Element = type === "removed" ? "del" : "ins";
    return (
        <>
            <Element className={type === "removed" ? styles.removed : styles.added}>
                <span className={styles.visuallyHidden}>{type === "removed" ? "Removed: " : "Added: "}</span>
                {content}
            </Element>
            {text.slice(content.length)}
        </>
    );
}

function Value({ value, type }: { value: string | null; type: "removed" | "added" }) {
    return value == null ? <span className={styles.empty}>Empty</span> : <Part type={type} text={value} />;
}

/**
 * What changed in a field: an edited text as one text with the words marked that were removed and added, any other value as the old
 * one and the new one.
 */
export function ValueDiff({ change: { field, before, after } }: { change: FieldChange }) {
    const parts = textFields.has(field) && before != null && after != null ? diffWords(before, after) : [];
    if (parts.length > 0 && isEdit(parts)) {
        const keys = keysByContent(parts.map(({ type, text }) => `${type}-${text}`));
        return (
            <span className={styles.diff}>
                {parts.map((part, index) => (
                    <Part key={keys[index]} {...part} />
                ))}
            </span>
        );
    }
    return (
        <span className={styles.diffValues}>
            <Value value={before} type="removed" />
            <Icon name="arrow-right" size="small" className={styles.diffArrow} />
            <Value value={after} type="added" />
        </span>
    );
}
