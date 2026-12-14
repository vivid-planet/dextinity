import { Controller, type DynamicModule, Get, HttpCode, HttpStatus, Module, type ModuleMetadata, type Type } from "@nestjs/common";
import { McpModule } from "@nestjs/mcp";
import type { z } from "zod";

import { CorePermission } from "../common/enum/core-permission.enum.js";
import type { FileInterface } from "../dam/files/entities/file.entity.js";
import { RequiredPermission } from "../user-permissions/decorators/required-permission.decorator.js";
import { BlockTools } from "./block.tools.js";
import { createDamTools } from "./dam.tools.js";
import { createPageTreeTools, type PageTreeToolsOptions } from "./page-tree.tools.js";

export interface AiModeMcpModuleOptions {
    /** The URL of the admin, from whose pages the AI Mode's chat calls the server. */
    adminUrl: string;
    /** The project's DAM. Leave it out for a project without DAM. */
    dam?: {
        File: Type<FileInterface>;
        /** The schema of the DAM's scope, which the agent passes to list the files of a scope. Leave it out for a DAM without scope. */
        scopeSchema?: z.ZodType;
    };
    /** The project's page tree. Leave it out for a project without page tree. */
    pageTree?: PageTreeToolsOptions;
    /** The project's own tools, e.g. for its documents. */
    tools?: Type[];
    /** The modules of the services the project's tools inject, e.g. the module of its pages. */
    imports?: ModuleMetadata["imports"];
}

const mcpPath = "mcp";

const aiModePermission = RequiredPermission(CorePermission.aiMode, { skipScopeCheck: true });

/**
 * After connecting, the chat's MCP client asks for a stream of the server's own messages. The server sends none,
 * because it serves every request statelessly. The 405 the SDK answers with is allowed by the protocol, but the browser
 * logs it as an error on every page load of the admin. An answer without a body ends the stream for the client, without
 * a reconnection.
 */
@Controller(mcpPath)
@aiModePermission
class AiModeMcpStreamController {
    @Get()
    @HttpCode(HttpStatus.NO_CONTENT)
    openStream(): void {}
}

/**
 * The MCP server of the admin's AI Mode: tools that give the agent the page tree, the DAM files, the block schemas and
 * what the project adds, e.g. its documents, and let it change the page tree, as the user the request was authenticated as.
 */
@Module({})
export class AiModeMcpModule {
    static forRoot({ adminUrl, dam, pageTree, tools = [], imports = [] }: AiModeMcpModuleOptions): DynamicModule {
        return {
            module: AiModeMcpModule,
            imports: [
                ...imports,
                McpModule.forRoot({
                    name: "dextinity-cms-ai-mode",
                    version: "1.0.0",
                    path: mcpPath,
                    // As the AI Hub proxy: the server serves the AI Mode's chat. No scope, because a JSON-RPC request
                    // carries none; each tool declares the permission and the scope it reads.
                    decorators: [aiModePermission],
                    include: [AiModeMcpModule],
                    // The chat calls the server from the admin in the browser.
                    http: { allowedOrigins: [new URL(adminUrl).hostname] },
                }),
            ],
            // Before McpModule's controller, which answers every method of the path.
            controllers: [AiModeMcpStreamController],
            providers: [BlockTools, ...(dam ? [createDamTools(dam)] : []), ...(pageTree ? [createPageTreeTools(pageTree)] : []), ...tools],
        };
    }
}
