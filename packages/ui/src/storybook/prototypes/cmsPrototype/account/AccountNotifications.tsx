import { useState } from "react";

import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Field } from "../../../../components/field/Field";
import { Panel } from "../../../../components/panel/Panel";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import styles from "./account.module.scss";
import { type NotificationChannel, notificationEvents } from "./accountData";

const channels: { value: NotificationChannel; label: string }[] = [
    { value: "inApp", label: "In the CMS" },
    { value: "email", label: "E-mail" },
];

type Digest = "immediately" | "daily" | "weekly";

const digestOptions: { value: Digest; label: string }[] = [
    { value: "immediately", label: "Right away" },
    { value: "daily", label: "Once a day" },
    { value: "weekly", label: "Once a week" },
];

/** Which events reach the user, and where: in the CMS's notifications or by e-mail, right away or bundled. */
export function AccountNotifications() {
    const [choices, setChoices] = useState(() => Object.fromEntries(notificationEvents.map((event) => [event.id, event.defaults])));
    const [digest, setDigest] = useState<Digest>("daily");
    const emailCount = notificationEvents.filter((event) => choices[event.id].email).length;

    return (
        <div className={styles.sections}>
            <Panel title="Notify me about" description="Things that need you or that you started.">
                <div className={styles.tableScroller}>
                    <table className={styles.notifications}>
                        <thead>
                            <tr>
                                <th scope="col">Event</th>
                                {channels.map((channel) => (
                                    <th key={channel.value} scope="col">
                                        {channel.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {notificationEvents.map((event) => (
                                <tr key={event.id}>
                                    <th scope="row">
                                        <span className={styles.eventText}>
                                            <span>{event.label}</span>
                                            <span className={styles.muted}>{event.description}</span>
                                        </span>
                                    </th>
                                    {channels.map((channel) => (
                                        <td key={channel.value}>
                                            <Checkbox
                                                aria-label={`${event.label}: ${channel.label}`}
                                                checked={choices[event.id][channel.value]}
                                                onChange={(checked) =>
                                                    setChoices((current) => ({
                                                        ...current,
                                                        [event.id]: { ...current[event.id], [channel.value]: checked },
                                                    }))
                                                }
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Panel>
            <Panel
                title="E-mails"
                description={emailCount === 0 ? "You get no e-mails." : `For ${emailCount} of ${notificationEvents.length} events.`}
            >
                <Field label="Send them" layout="group" description="Reviews you're asked for always come right away.">
                    <SegmentedControl
                        aria-label="Send them"
                        options={digestOptions}
                        value={digest}
                        onChange={setDigest}
                        disabled={emailCount === 0}
                    />
                </Field>
            </Panel>
        </div>
    );
}
