import type { CurrentUser } from "./dto/current-user.js";
import type { SystemUser } from "./user-permissions.types.js";

export interface UserStorage {
    user: CurrentUser | SystemUser;
}
