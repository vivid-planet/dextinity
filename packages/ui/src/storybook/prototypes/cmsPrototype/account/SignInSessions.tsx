import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { Icon } from "../../../../components/icon/Icon";
import { Panel } from "../../../../components/panel/Panel";
import styles from "./account.module.scss";
import { initialSessions } from "./accountData";

/** Where the user is signed in; a device they don't recognize or lost can be signed out from here. */
export function SignInSessions() {
    const [sessions, setSessions] = useState(initialSessions);
    const otherCount = sessions.filter((session) => session.isCurrent !== true).length;
    return (
        <Panel
            title="Signed in on"
            description="Sign out a device you don't use anymore or don't recognize."
            actions={
                otherCount > 0 && (
                    <Button
                        variant="outlined"
                        color="secondary"
                        onClick={() => setSessions((current) => current.filter((session) => session.isCurrent === true))}
                    >
                        Sign out all others
                    </Button>
                )
            }
        >
            <ul className={styles.connections}>
                {sessions.map((session) => (
                    <li key={session.id} className={styles.connection}>
                        <span className={styles.connectionIcon}>
                            <Icon name={session.icon} />
                        </span>
                        <span className={styles.connectionText}>
                            <span className={styles.strong}>
                                {session.device} <span className={styles.muted}>· {session.browser}</span>
                            </span>
                            <span className={styles.muted}>
                                {session.place} · {session.lastActive}
                            </span>
                        </span>
                        {session.isCurrent === true ? (
                            <Chip size="small" variant="outlined" color="success">
                                This device
                            </Chip>
                        ) : (
                            <Button
                                variant="text"
                                color="error"
                                size="small"
                                onClick={() => setSessions((current) => current.filter((candidate) => candidate.id !== session.id))}
                            >
                                Sign out
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
        </Panel>
    );
}
