import type { CurrentUser } from "../user-permissions/dto/current-user.js";
import type { SystemUser } from "../user-permissions/user-permissions.types.js";

// Public endpoints without guards don't store a user, but their changes must still be logged.
const userIdWithoutStoredUser = "system";

export function getActionLogUserId(user: CurrentUser | SystemUser | undefined): string {
    if (user === undefined) {
        return userIdWithoutStoredUser;
    }
    return typeof user === "string" ? user : user.id;
}
