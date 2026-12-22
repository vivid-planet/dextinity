import { Button } from "../../../../components/button/Button";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { KeyboardShortcut } from "../../../../components/keyboardShortcut/KeyboardShortcut";
import { useKeyboardShortcut } from "../../../../components/keyboardShortcut/useKeyboardShortcut";
import { KeyValueList } from "../../../../components/keyValueList/KeyValueList";
import { StatusIndicator } from "../../../../components/statusIndicator/StatusIndicator";
import type { NewsArticle } from "../cmsData";
import { formatArticleDate } from "../CmsNews";
import styles from "./ArticlePeek.module.scss";

export interface ArticlePeekProps {
    article: NewsArticle;
    /** The position of the article in the list, counted from 0. */
    index: number;
    total: number;
    onStep: (delta: -1 | 1) => void;
    onPublishToggle: (article: NewsArticle) => void;
}

/**
 * An article next to the list, to look through the news without leaving it: J and K, or the arrow buttons, step to the next and
 * previous one; the editor is one click away.
 */
export function ArticlePeek({ article, index, total, onStep, onPublishToggle }: ArticlePeekProps) {
    useKeyboardShortcut("j", () => onStep(1));
    useKeyboardShortcut("k", () => onStep(-1));
    const published = article.status === "published";

    return (
        <div className={styles.root}>
            <div className={styles.stepper}>
                <span className={styles.position}>
                    {index + 1} of {total}
                </span>
                <span className={styles.stepHint} aria-hidden>
                    <KeyboardShortcut shortcut="k" /> <KeyboardShortcut shortcut="j" />
                </span>
                <IconButton
                    size="small"
                    variant="outlined"
                    color="secondary"
                    aria-label="Previous article"
                    disabled={index === 0}
                    onClick={() => onStep(-1)}
                >
                    <Icon name="chevron-up" />
                </IconButton>
                <IconButton
                    size="small"
                    variant="outlined"
                    color="secondary"
                    aria-label="Next article"
                    disabled={index === total - 1}
                    onClick={() => onStep(1)}
                >
                    <Icon name="chevron-down" />
                </IconButton>
            </div>
            <img src={article.image} alt="" className={styles.image} />
            <div className={styles.heading}>
                <StatusIndicator status={article.status} />
                <h3 className={styles.title}>{article.title}</h3>
                <p className={styles.teaser}>{article.teaser}</p>
            </div>
            <KeyValueList
                items={[
                    { key: "Category", value: article.category },
                    { key: "Author", value: article.author },
                    { key: "Date", value: formatArticleDate(article.date) },
                    { key: "ID", value: <span className={styles.mono}>{article.id}</span> },
                ]}
            />
            <div className={styles.actions}>
                <Button href={`#news/${article.id}`} startIcon={<Icon name="edit" />}>
                    Open editor
                </Button>
                <Button variant="outlined" color="secondary" onClick={() => onPublishToggle(article)}>
                    {published ? "Unpublish" : "Publish"}
                </Button>
            </div>
        </div>
    );
}
