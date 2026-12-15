type ActionLogEntityRow = {
    entityId: string;
    displayName?: string | null;
    snapshotUser?: { id: string; name?: string | null } | null;
};

/**
 * Names the user that the entity belongs to, for instance the user of a permission. Otherwise, shows the entity's ID
 * when the display name doesn't.
 */
export function getEntitySecondaryText({ entityId, displayName, snapshotUser }: ActionLogEntityRow): string | undefined {
    if (snapshotUser) {
        return snapshotUser.name ?? snapshotUser.id;
    }
    return displayName ? entityId : undefined;
}
