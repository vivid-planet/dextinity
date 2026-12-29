import { Icon } from "../../../components/icon/Icon";
import styles from "./cmsPrototype.module.scss";

/**
 * Stands in for a text that isn't written yet. Each line is as high as a line of the text around it, so the page doesn't move when the
 * text arrives.
 */
export function TextPlaceholder({ widths }: { widths: string[] }) {
    return (
        <span className={styles.textPlaceholder} aria-hidden>
            {widths.map((width) => (
                <span key={width} className={styles.textPlaceholderLine}>
                    <span style={{ inlineSize: width }} />
                </span>
            ))}
        </span>
    );
}

export function ImagePlaceholder() {
    return (
        <div className={styles.previewImagePlaceholder} aria-hidden>
            <Icon name="image" />
        </div>
    );
}

/** An empty list keeps its room and offers to add the first block. */
export function EmptyList({ label, onAdd }: { label: string; onAdd: (button: HTMLElement) => void }) {
    return (
        <div className={styles.emptyList} data-empty-list>
            <button
                type="button"
                className={styles.emptyListButton}
                onClick={(event) => {
                    event.stopPropagation();
                    onAdd(event.currentTarget);
                }}
            >
                <Icon name="plus" />
                {label}
            </button>
        </div>
    );
}
