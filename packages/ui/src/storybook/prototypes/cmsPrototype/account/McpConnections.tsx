import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { ConfirmDialog } from "../../../../components/confirmDialog/ConfirmDialog";
import { CopyField } from "../../../../components/copyField/CopyField";
import { Dialog } from "../../../../components/dialog/Dialog";
import { EmptyState } from "../../../../components/emptyState/EmptyState";
import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { Panel } from "../../../../components/panel/Panel";
import { RadioGroup } from "../../../../components/radioGroup/RadioGroup";
import styles from "./account.module.scss";
import { useCmsAccount } from "./AccountContext";
import { type McpAccess, mcpAccessLabels, type McpConnection, mcpServerUrl } from "./accountData";

function ConnectClientDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const [access, setAccess] = useState<McpAccess>("read");
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Connect an AI client"
            description="Claude, Cursor, or any other client that speaks MCP. It signs in as you and can never do more than you can."
            footer={<Button onClick={() => onOpenChange(false)}>Done</Button>}
        >
            <div className={styles.form}>
                <Field label="What the client may do" layout="group">
                    <RadioGroup
                        name="mcp-access"
                        variant="card"
                        value={access}
                        onChange={setAccess}
                        options={(Object.keys(mcpAccessLabels) as McpAccess[]).map((value) => ({
                            value,
                            label: mcpAccessLabels[value].label,
                            description: mcpAccessLabels[value].description,
                        }))}
                    />
                </Field>
                <Field label="Server address" description="Add it in the client's MCP settings. The client then asks you to sign in here once.">
                    <CopyField value={mcpServerUrl} />
                </Field>
            </div>
        </Dialog>
    );
}

/** The AI clients the user connected, managed only here; the user menu links to this section. */
export function McpConnections() {
    const { mcpConnections: connections, setMcpConnections: setConnections } = useCmsAccount();
    const [connectOpen, setConnectOpen] = useState(false);
    // The connection stays set while the dialog closes, so its name doesn't disappear from the title
    const [revoking, setRevoking] = useState<McpConnection | null>(null);
    const [revokeOpen, setRevokeOpen] = useState(false);

    return (
        <Panel
            title="MCP connections"
            description="AI clients that work in the CMS on your behalf, with your rights at most."
            actions={
                <Button variant="outlined" color="secondary" startIcon={<Icon name="plus" />} onClick={() => setConnectOpen(true)}>
                    Connect a client
                </Button>
            }
        >
            {connections.length === 0 ? (
                <EmptyState
                    icon={<Icon name="hub" />}
                    title="No AI client connected"
                    description="Connect Claude or another client to search, read, and draft content from there."
                />
            ) : (
                <ul className={styles.connections}>
                    {connections.map((connection) => (
                        <li key={connection.id} className={styles.connection}>
                            <span className={styles.connectionIcon}>
                                <Icon name="hub" />
                            </span>
                            <span className={styles.connectionText}>
                                <span className={styles.strong}>
                                    {connection.client} <span className={styles.muted}>· {connection.device}</span>
                                </span>
                                <span className={styles.muted}>
                                    Connected {connection.connected} · Last used {connection.lastUsed}
                                </span>
                            </span>
                            <Chip size="small" variant="outlined" color={connection.access === "write" ? "warning" : "secondary"}>
                                {mcpAccessLabels[connection.access].label}
                            </Chip>
                            <Button
                                variant="text"
                                color="error"
                                size="small"
                                onClick={() => {
                                    setRevoking(connection);
                                    setRevokeOpen(true);
                                }}
                            >
                                Disconnect
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
            <ConnectClientDialog key={connectOpen ? "open" : "closed"} open={connectOpen} onOpenChange={setConnectOpen} />
            <ConfirmDialog
                open={revokeOpen}
                onOpenChange={setRevokeOpen}
                title={`Disconnect ${revoking?.client ?? ""}?`}
                description="It can't reach the CMS anymore until you connect it again. What it changed stays."
                confirmLabel="Disconnect"
                color="error"
                onConfirm={() => {
                    setConnections((current) => current.filter((connection) => connection.id !== revoking?.id));
                    setRevokeOpen(false);
                }}
            />
        </Panel>
    );
}
