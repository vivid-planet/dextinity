import { Icon } from "../../../../components/icon/Icon";
import type { IconName } from "../../../../components/icon/iconRegistry";
import { Link } from "../../../../components/link/Link";
import { Panel } from "../../../../components/panel/Panel";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useCmsAccess } from "../users/CmsAccessContext";
import styles from "./account.module.scss";
import { activityEntries, viewedAsEntries } from "./accountData";

const kindIcons: Record<string, IconName> = { Page: "page", News: "news", Assets: "images", Redirect: "forward", User: "user" };

/** What the user changed lately, to jump back into it, and who viewed the CMS as them, so impersonation is never hidden. */
export function AccountActivity() {
    const prototype = usePrototypeNavigation();
    const { canOpen } = useCmsAccess();
    return (
        <div className={styles.columns}>
            <Panel title="Your recent changes" description="Jump back to where you left off.">
                <ul className={styles.activity}>
                    {activityEntries
                        .filter((entry) => canOpen(entry.pageId))
                        .map((entry) => (
                            <li key={entry.id} className={styles.activityEntry}>
                                <span className={styles.connectionIcon}>
                                    <Icon name={kindIcons[entry.kind] ?? "edit"} />
                                </span>
                                <span className={styles.activityText}>
                                    <span>
                                        {entry.action}{" "}
                                        <Link
                                            color="accent"
                                            className={styles.inlineLink}
                                            href={`#${entry.pageId}`}
                                            onClick={(event) => {
                                                event.preventDefault();
                                                prototype?.navigate(entry.pageId);
                                            }}
                                        >
                                            {entry.target}
                                        </Link>
                                    </span>
                                    <span className={styles.muted}>
                                        {entry.kind} · {entry.when}
                                    </span>
                                </span>
                            </li>
                        ))}
                </ul>
            </Panel>
            <Panel title="Viewed as you" description="Administrators can view the CMS as you to help you. You always see when they did.">
                {viewedAsEntries.length === 0 ? (
                    <p className={styles.muted}>Nobody has viewed the CMS as you.</p>
                ) : (
                    <ul className={styles.activity}>
                        {viewedAsEntries.map((entry) => (
                            <li key={entry.id} className={styles.activityEntry}>
                                <span className={styles.connectionIcon}>
                                    <Icon name="impersonate" />
                                </span>
                                <span className={styles.activityText}>
                                    <span>{entry.who} viewed the CMS as you</span>
                                    <span className={styles.muted}>
                                        {entry.when} · {entry.duration}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>
        </div>
    );
}
