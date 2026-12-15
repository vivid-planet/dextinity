import { createMock } from "@golevelup/ts-vitest";
import { Entity, PrimaryKey } from "@mikro-orm/decorators/legacy";
import { EntityManager, RawQueryFragment } from "@mikro-orm/postgresql";
import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it } from "vitest";

import { DiscoverService } from "../dependencies/discover.service.js";
import { AbstractAccessControlService } from "../user-permissions/access-control.service.js";
import { DisablePermissionCheck, RequiredPermission } from "../user-permissions/decorators/required-permission.decorator.js";
import { ScopedEntity } from "../user-permissions/decorators/scoped-entity.decorator.js";
import { CurrentUser, CurrentUserPermission } from "../user-permissions/dto/current-user.js";
import type { ContentScope } from "../user-permissions/interfaces/content-scope.interface.js";
import { UserPermissionsService } from "../user-permissions/user-permissions.service.js";
import type { AccessControlServiceInterface, Permission } from "../user-permissions/user-permissions.types.js";
import { ActionLogsAclService } from "./action-logs.acl.service.js";
import { ActionLogs } from "./action-logs.decorator.js";
import { ActionLogsService } from "./action-logs.service.js";

@Entity()
@ActionLogs()
@RequiredPermission("news" as Permission)
@ScopedEntity(() => ({ domain: "main", language: "en" }))
class News {
    @PrimaryKey()
    id: number;
}

@Entity()
@ActionLogs()
@RequiredPermission("products" as Permission, { skipScopeCheck: true })
class Product {
    @PrimaryKey()
    id: number;
}

@Entity()
@ActionLogs()
@RequiredPermission(DisablePermissionCheck)
class PublicEntity {
    @PrimaryKey()
    id: number;
}

class AccessControlService extends AbstractAccessControlService {}

class GermanNewsDeniedAccessControlService extends AbstractAccessControlService {
    isAllowed(user: CurrentUser, permission: Permission, contentScope?: ContentScope): boolean {
        if (permission === ("news" as Permission) && (contentScope as { language?: string } | undefined)?.language === "de") {
            return false;
        }
        return super.isAllowed(user, permission, contentScope);
    }
}

const defaultNewsRowScopes: ContentScope[] = [
    { domain: "main", language: "en" },
    { domain: "main", language: "de" },
    { domain: "secondary", language: "en" },
];

const createEntityManager = (newsRowScopes: ContentScope[] = defaultNewsRowScopes) =>
    createMock<EntityManager>({
        getMetadata: () => ({ tableName: "ActionLog" }) as never,
        getConnection: () =>
            ({
                execute: async () => newsRowScopes.map((rowScope) => ({ entityName: "News", rowScope })),
            }) as never,
    });

const createUserPermissionsService = () =>
    createMock<UserPermissionsService>({
        isSystemUser: (id: string) => id === "system-user",
    });

const createAclService = ({
    accessControlService = new AccessControlService(),
    newsRowScopes,
}: {
    accessControlService?: AccessControlServiceInterface;
    newsRowScopes?: ContentScope[];
} = {}): ActionLogsAclService => {
    const actionLogsService = new ActionLogsService(
        createMock(),
        createMock<DiscoverService>({
            discoverTargetEntities: () =>
                [News, Product, PublicEntity].map((entity) => ({
                    entity,
                    metadata: { primaryKeys: ["id"], properties: { id: { columnTypes: ["uuid"] } } },
                })) as never,
        }),
    );
    actionLogsService.onModuleInit();
    return new ActionLogsAclService(createEntityManager(newsRowScopes), actionLogsService, createUserPermissionsService(), accessControlService);
};

const actionLogPermission: CurrentUserPermission = { permission: "actionLog" as Permission, contentScopes: [{ domain: "main" }] };

const user = (...permissions: CurrentUserPermission[]): CurrentUser =>
    ({ id: "1", name: "User", email: "user@example.com", permissions }) as CurrentUser;

const getEntityFilters = (filter: unknown) => (filter as { $or: Array<Record<string, unknown>> }).$or;

const getNewsFilter = (filter: unknown) => getEntityFilters(filter).find(({ entityName }) => entityName === "News");

const getAllowedNewsScopes = (filter: unknown): ContentScope[] => {
    const rawKey = Reflect.ownKeys(getNewsFilter(filter) ?? {}).find((key) => RawQueryFragment.isKnownFragmentSymbol(key));
    return JSON.parse(RawQueryFragment.getKnownFragment(rawKey)?.params[0] as string);
};

describe("ActionLogsAclService", () => {
    const aclService = createAclService();

    it("does not restrict a system user", async () => {
        await expect(aclService.getReadableActionLogsFilter("system-user")).resolves.toEqual({});
    });

    it("denies an unknown system user", async () => {
        await expect(aclService.getReadableActionLogsFilter("other-user")).rejects.toThrow(ForbiddenException);
    });

    it("includes only entities whose permission the user holds, without restricting the scope of those that skip the scope check", async () => {
        const entityFilters = getEntityFilters(
            await aclService.getReadableActionLogsFilter(user(actionLogPermission, { permission: "products" as Permission, contentScopes: [] })),
        );

        expect(entityFilters).toEqual([{ entityName: "Product" }]);
    });

    it("excludes entities that disable the permission check", async () => {
        const entityFilters = getEntityFilters(
            await aclService.getReadableActionLogsFilter(
                user(
                    actionLogPermission,
                    { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "en" }] },
                    { permission: "products" as Permission, contentScopes: [] },
                ),
            ),
        );

        expect(entityFilters.map(({ entityName }) => entityName)).toEqual(["Product", "News"]);
    });

    it("restricts scoped entities to the rows of the scopes the user is allowed in", async () => {
        const filter = await aclService.getReadableActionLogsFilter(
            user(actionLogPermission, { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "en" }] }),
        );

        expect(getAllowedNewsScopes(filter)).toEqual([{ domain: "main", language: "en" }]);
    });

    it("allows every row scope matched by a wildcard grant", async () => {
        const filter = await aclService.getReadableActionLogsFilter(
            user(actionLogPermission, { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "*" }] }),
        );

        expect(getAllowedNewsScopes(filter)).toEqual([
            { domain: "main", language: "en" },
            { domain: "main", language: "de" },
        ]);
    });

    it("honors an access control service that denies a scope the grants cover", async () => {
        const filter = await createAclService({ accessControlService: new GermanNewsDeniedAccessControlService() }).getReadableActionLogsFilter(
            user(actionLogPermission, { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "*" }] }),
        );

        expect(getAllowedNewsScopes(filter)).toEqual([{ domain: "main", language: "en" }]);
    });

    it("excludes scoped entities when the user is allowed in none of their row scopes", async () => {
        await expect(
            aclService.getReadableActionLogsFilter(user(actionLogPermission, { permission: "news" as Permission, contentScopes: [] })),
        ).resolves.toBeNull();
    });

    it("excludes scoped entities when the access control service denies all of their row scopes", async () => {
        await expect(
            createAclService({
                accessControlService: new GermanNewsDeniedAccessControlService(),
                newsRowScopes: [{ domain: "main", language: "de" }],
            }).getReadableActionLogsFilter(
                user(actionLogPermission, { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "*" }] }),
            ),
        ).resolves.toBeNull();
    });

    it("excludes scoped entities that have no logged rows", async () => {
        await expect(
            createAclService({ newsRowScopes: [] }).getReadableActionLogsFilter(
                user(actionLogPermission, { permission: "news" as Permission, contentScopes: [{ domain: "main", language: "en" }] }),
            ),
        ).resolves.toBeNull();
    });

    it("returns null when the user can read no entity", async () => {
        await expect(aclService.getReadableActionLogsFilter(user(actionLogPermission))).resolves.toBeNull();
    });
});
