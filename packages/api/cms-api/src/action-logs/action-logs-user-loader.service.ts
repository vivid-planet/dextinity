import { Injectable, Scope } from "@nestjs/common";
import DataLoader from "dataloader";

import { UserPermissionsService } from "../user-permissions/user-permissions.service.js";
import { ActionLogsUser } from "./dto/action-logs-user.js";
import { userIdWithoutStoredUser } from "./get-action-log-user-id.js";

@Injectable({ scope: Scope.REQUEST })
export class ActionLogsUserLoaderService {
    private dataLoader: DataLoader<string, ActionLogsUser>;

    constructor(private readonly userPermissionsService: UserPermissionsService) {
        this.dataLoader = new DataLoader<string, ActionLogsUser>(async (userIds) => {
            const nonSystemUserIds = userIds.filter((userId) => !this.isSystemUser(userId));
            const users = nonSystemUserIds.length > 0 ? await this.userPermissionsService.findUsersByIds(nonSystemUserIds) : [];
            return userIds.map((userId) => {
                if (this.isSystemUser(userId)) {
                    return { id: userId, name: userId };
                }
                const user = users[nonSystemUserIds.indexOf(userId)];
                return user ? { id: user.id, name: user.name } : { id: userId };
            });
        });
    }

    load(userId: string): Promise<ActionLogsUser> {
        return this.dataLoader.load(userId);
    }

    private isSystemUser(userId: string): boolean {
        return userId === userIdWithoutStoredUser || this.userPermissionsService.isSystemUser(userId);
    }
}
