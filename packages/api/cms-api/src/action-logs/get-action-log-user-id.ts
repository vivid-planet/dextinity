import type { CurrentUser } from "../user-permissions/dto/current-user.js";
import type { SystemUser } from "../user-permissions/user-permissions.types.js";

// Public endpoints without guards and jobs that don't run as a system user store no user, but their changes must still be logged.
export const unknownUserId = "unknown";

export function getActionLogUserId(user: CurrentUser | SystemUser = unknownUserId): string {
    return typeof user === "string" ? user : user.id;
}
