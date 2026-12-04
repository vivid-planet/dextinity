import styles from "./NewWindowHint.module.scss";

export const defaultNewWindowHint = "(opens in new window)";

// The leading space keeps screen readers from merging the hint with the last word of the link text
export const NewWindowHint = ({ children }: { children: string }) => <span className={styles.visuallyHidden}>{` ${children}`}</span>;
