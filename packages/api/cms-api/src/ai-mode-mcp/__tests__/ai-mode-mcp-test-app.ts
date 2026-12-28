import { MikroORM, NotFoundError } from "@mikro-orm/postgresql";
import type { Client } from "@modelcontextprotocol/client";
import {
    type CanActivate,
    type ExecutionContext,
    type INestApplication,
    Injectable,
    type MiddlewareConsumer,
    Module,
    type NestModule,
    type Provider,
    type Type,
} from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { connectMcpClient } from "@nestjs/mcp/testing";
import { Test } from "@nestjs/testing";
import { IsEnum, IsOptional, IsString } from "class-validator";
import { z } from "zod";

import { BlockData, BlockInput, blockInputToData, createBlock } from "../../blocks/block.js";
import { getRequestFromExecutionContext } from "../../common/decorators/utils.js";
import { CorePermission } from "../../common/enum/core-permission.enum.js";
import { ExceptionFilter } from "../../common/errors/exception.filter.js";
import type { FileInterface } from "../../dam/files/entities/file.entity.js";
import { FilesService } from "../../dam/files/files.service.js";
import { DiscoverService } from "../../dependencies/discover.service.js";
import { PageTreeNodeBaseCreateInput, PageTreeNodeBaseUpdateInput } from "../../page-tree/dto/page-tree-node.input.js";
import { PAGE_TREE_CONFIG } from "../../page-tree/page-tree.constants.js";
import { PageTreeService } from "../../page-tree/page-tree.service.js";
import type { PageTreeNodeInterface } from "../../page-tree/types.js";
import { UserPermissionsGuard } from "../../user-permissions/auth/user-permissions.guard.js";
import { ContentScopeService } from "../../user-permissions/content-scope.service.js";
import type { CurrentUser } from "../../user-permissions/dto/current-user.js";
import { ACCESS_CONTROL_SERVICE, USER_PERMISSIONS_OPTIONS } from "../../user-permissions/user-permissions.constants.js";
import { UserStorageMiddleware } from "../../user-permissions/user-storage.middleware.js";
import { UserStorageService } from "../../user-permissions/user-storage.service.js";
import { AiModeMcpModule, type AiModeMcpModuleOptions } from "../ai-mode-mcp.module.js";

// The app of the specs covers what a direct call to a tool method doesn't go through: the user the authentication puts
// on the request, the permission checks of `UserPermissionsGuard` that the tools declare, and the answers to a refused
// call.

export const allowedScope = { domain: "main", language: "en" };

export const adminUrl = "https://admin.example.com";

class TestBlockData extends BlockData {}

class TestBlockInput extends BlockInput {
    transformToBlockData(): TestBlockData {
        return blockInputToData(TestBlockData, this);
    }
}

// The root blocks of the project's entities, which the block tools describe.
const rootBlocks = ["PageContent", "RichText"].map((name) => ({ block: createBlock(TestBlockData, TestBlockInput, { name }) }));

// Only the classes matter, as the entities `@AffectedEntity` reads the scope of.
export class TestDamFile {}
export class TestPageTreeNode {}

enum UserGroup {
    all = "all",
    editor = "editor",
}

// As a project's inputs of the page tree mutations, with a field of its own.
class TestPageTreeNodeCreateInput extends PageTreeNodeBaseCreateInput {
    @IsEnum(UserGroup)
    @IsOptional()
    userGroup?: UserGroup;

    @IsString()
    @IsOptional()
    note?: string | null;
}

class TestPageTreeNodeUpdateInput extends PageTreeNodeBaseUpdateInput {
    @IsEnum(UserGroup)
    @IsOptional()
    userGroup?: UserGroup;

    @IsString()
    @IsOptional()
    note?: string | null;
}

const users: Record<string, CurrentUser | string> = {
    editor: { id: "editor", name: "Editor" } as CurrentUser,
    editorWithoutAiMode: { id: "editorWithoutAiMode", name: "Editor without AI Mode" } as CurrentUser,
    editorWithoutPageTree: { id: "editorWithoutPageTree", name: "Editor without page tree" } as CurrentUser,
    system: "system-user",
};

// Stands in for DextinityAuthGuard: authenticates the request as the user its header names.
@Injectable()
class HeaderAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = getRequestFromExecutionContext(context);
        const userName = request?.headers["x-test-user"];
        if (!request || typeof userName !== "string") {
            return false;
        }
        request.user = users[userName];
        return request.user !== undefined;
    }
}

const accessControlService = {
    isAllowed: (user: CurrentUser, permission: string, scope?: Record<string, string>) =>
        permission === CorePermission.aiMode
            ? user.id !== "editorWithoutAiMode"
            : [CorePermission.pageTree, CorePermission.dam].includes(permission as CorePermission) &&
              !(permission === CorePermission.pageTree && user.id === "editorWithoutPageTree") &&
              Object.entries(scope ?? {}).every(([dimension, value]) => value === (allowedScope as Record<string, string>)[dimension]),
};

const permissionProviders: Provider[] = [
    ContentScopeService,
    UserStorageService,
    { provide: ACCESS_CONTROL_SERVICE, useValue: accessControlService },
    { provide: USER_PERMISSIONS_OPTIONS, useValue: { systemUsers: ["system-user"] } },
    { provide: DiscoverService, useValue: { discoverRootBlocks: () => rootBlocks } },
];

// Nest resolves the services of all tools of the module, also of those a spec doesn't call.
const serviceStubs: Provider[] = [FilesService, MikroORM, PageTreeService, PAGE_TREE_CONFIG].map((token) => ({
    provide: token,
    useValue: {},
}));

function getToken(provider: Provider): unknown {
    return typeof provider === "function" ? provider : provider.provide;
}

/** The ORM `@AffectedEntity` finds the entity it reads the scope of with. */
export function createOrmProvider(rowsByEntity: Map<unknown, { id: string }[]>): Provider {
    return {
        provide: MikroORM,
        useValue: {
            em: {
                findOneOrFail: async (entity: { name: string }, id: string) => {
                    const row = rowsByEntity.get(entity)?.find((candidate) => candidate.id === id);
                    if (!row) {
                        throw NotFoundError.findOneFailed(entity.name, { id });
                    }
                    return row;
                },
                getMetadata: () => ({ get: () => ({ getPrimaryProps: () => [{ type: "uuid" }] }) }),
            },
        },
    };
}

// The services the tools get from the app's modules, and the middleware that starts the user storage of a request, as
// `UserPermissionsModule` applies it.
@Module({})
class AppServicesModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer.apply(UserStorageMiddleware).forRoutes("*path");
    }
}

/**
 * Builds the app with the services the spec provides for the tools it calls. The module serves the blocks `PageContent`
 * and `RichText`, a DAM scoped by domain and a page tree scoped by domain and language, whose nodes have a user group and a note,
 * unless the spec passes options of its own.
 */
export async function createMcpTestApp({ providers = [], options = {} }: { providers?: Provider[]; options?: Partial<AiModeMcpModuleOptions> } = {}) {
    const providedTokens = new Set(providers.map(getToken));
    const appProviders = [...permissionProviders, ...serviceStubs.filter((stub) => !providedTokens.has(getToken(stub))), ...providers];

    const moduleRef = await Test.createTestingModule({
        imports: [
            { module: AppServicesModule, global: true, providers: appProviders, exports: appProviders },
            AiModeMcpModule.forRoot({
                adminUrl,
                dam: { File: TestDamFile as Type<FileInterface>, scopeSchema: z.strictObject({ domain: z.string() }) },
                pageTree: {
                    PageTreeNode: TestPageTreeNode as Type<PageTreeNodeInterface>,
                    PageTreeNodeCreateInput: TestPageTreeNodeCreateInput,
                    PageTreeNodeUpdateInput: TestPageTreeNodeUpdateInput,
                    scopeSchema: z.strictObject({ domain: z.string(), language: z.string() }),
                    categorySchema: z.enum(["mainNavigation", "topMenu"]),
                    defaultCategory: "mainNavigation",
                    documentTypes: ["Page", "Link"],
                    additionalFields: {
                        userGroup: z.enum(UserGroup).default(UserGroup.all).describe("The users the node is shown to"),
                        note: z.string().nullable().optional().describe("A note for the editors, null for none"),
                    },
                },
                ...options,
            }),
        ],
        providers: [
            { provide: APP_GUARD, useClass: HeaderAuthGuard },
            { provide: APP_GUARD, useClass: UserPermissionsGuard },
        ],
    }).compile();
    const app: INestApplication = moduleRef.createNestApplication();
    // As an app's main.ts sets them up. The global filter also catches the exceptions of tool calls that no filter of the tool catches.
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new ExceptionFilter(false));
    await app.listen(0);
    const clients: Record<string, Client> = {};
    const userStorageService = app.get(UserStorageService);
    // The test client calls the MCP endpoint in memory, past the middleware that starts the user storage of a request.
    const withUserStorage = <T>(call: () => Promise<T>) =>
        new Promise<T>((resolve, reject) => userStorageService.run(() => void call().then(resolve, reject)));

    return {
        endpoint: `${await app.getUrl()}/api/mcp`.replace("[::1]", "127.0.0.1"),
        async listTools(user = "editor") {
            clients[user] ??= await connectMcpClient(app, { headers: { "x-test-user": user } });
            return (await withUserStorage(() => clients[user].listTools())).tools;
        },
        async callTool(name: string, args: Record<string, unknown>, user = "editor") {
            clients[user] ??= await connectMcpClient(app, { headers: { "x-test-user": user } });
            const result = await withUserStorage(() => clients[user].callTool({ name, arguments: args }));
            const [content] = result.content as { type: "text"; text: string }[];
            return { text: content.text, isError: result.isError === true };
        },
        async close() {
            await Promise.all(Object.values(clients).map((client) => client.close()));
            await app.close();
        },
    };
}
