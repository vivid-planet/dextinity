import { Injectable, Logger } from "@nestjs/common";

import { isScopeCoveredBy, isScopeWithin } from "./content-scope-rules";
import { CurrentUser, CurrentUserPermission } from "./dto/current-user";
import { ContentScope } from "./interfaces/content-scope.interface";
import { AccessControlServiceInterface, Permission } from "./user-permissions.types";

@Injectable()
export abstract class AbstractAccessControlService implements AccessControlServiceInterface {
    private static readonly logger = new Logger(AbstractAccessControlService.name);

    isAllowed(user: CurrentUser, permission: Permission, contentScope?: ContentScope): boolean {
        if (!user.permissions) {
            return false;
        }
        return user.permissions.some(
            (p) =>
                p.permission === permission &&
                (!contentScope || p.contentScopes.some((permittedContentScope) => isScopeWithin(contentScope, permittedContentScope))),
        );
    }

    static isEqualOrMorePermissions(permissions: CurrentUserPermission[], targetPermissions: CurrentUserPermission[]): boolean {
        for (const permission of targetPermissions) {
            const currentUserPermission = permissions.find((p) => p.permission === permission.permission);
            if (!currentUserPermission) {
                this.logger.debug(`Missing permission "${permission.permission}".`);
                return false;
            }
            for (const contentScope of permission.contentScopes) {
                const hasCoveringContentScope = currentUserPermission.contentScopes.some((currentUserContentScope) =>
                    isScopeCoveredBy(contentScope, currentUserContentScope),
                );
                if (!hasCoveringContentScope) {
                    this.logger.debug(`Missing content scope ${JSON.stringify(contentScope)} for permission "${permission.permission}".`);
                    return false;
                }
            }
        }
        return true;
    }
}
