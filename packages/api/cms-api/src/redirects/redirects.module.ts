import { MikroOrmModule } from "@mikro-orm/nestjs";
import { type ClassProvider, type DynamicModule, Global, Module, type ModuleMetadata, type Type, type ValueProvider } from "@nestjs/common";

import type { Block } from "../blocks/block.js";
import { createOneOfBlock, type OneOfBlock } from "../blocks/factories/createOneOfBlock.js";
import { DependenciesResolverFactory } from "../dependencies/dependencies.resolver.factory.js";
import { InternalLinkBlock, type InternalLinkBlockData, type InternalLinkBlockInput } from "../page-tree/blocks/internal-link.block.js";
import { RedirectInputFactory } from "./dto/redirect-input.factory.js";
import { RedirectEntityFactory } from "./entities/redirect-entity.factory.js";
import { ImportRedirectsCommand } from "./import-redirects.command.js";
import { DefaultRedirectTargetUrlService, type RedirectTargetUrlServiceInterface } from "./redirect-target-url.service.js";
import { REDIRECTS_LINK_BLOCK, REDIRECTS_TARGET_URL_SERVICE } from "./redirects.constants.js";
import { createRedirectsResolver } from "./redirects.resolver.js";
import { RedirectsService } from "./redirects.service.js";
import { RedirectsExternalLinkBlock } from "./redirects-external-link.block.js";
import type { RedirectScopeInterface } from "./types.js";

type CustomTargets = Record<string, Block>;

export type RedirectsLinkBlock<Targets extends CustomTargets = Record<never, Block>> = OneOfBlock<
    Targets & { internal: Block<InternalLinkBlockData, InternalLinkBlockInput>; external: typeof RedirectsExternalLinkBlock }
>;

interface Config extends Pick<ModuleMetadata, "imports"> {
    customTargets?: CustomTargets;
    Scope?: Type<RedirectScopeInterface>;
    TargetUrlService?: Type<RedirectTargetUrlServiceInterface>;
}
@Global()
@Module({})
export class RedirectsModule {
    static register({ customTargets, Scope, TargetUrlService = DefaultRedirectTargetUrlService, imports }: Config = {}): DynamicModule {
        const linkBlock = createOneOfBlock(
            {
                supportedBlocks: { internal: InternalLinkBlock, external: RedirectsExternalLinkBlock, ...customTargets },
                allowEmpty: false,
            },
            {
                name: "RedirectsLink",
                description: "The target a redirect points to, for instance a page of the page tree or an external URL.",
            },
        );

        const Redirect = RedirectEntityFactory.create({ linkBlock, Scope });
        const RedirectInput = RedirectInputFactory.create({ linkBlock });
        const RedirectsResolver = createRedirectsResolver({ Redirect, RedirectInput, Scope });
        const RedirectsDependenciesResolver = DependenciesResolverFactory.create(Redirect);

        const linkBlockProvider: ValueProvider<RedirectsLinkBlock> = {
            provide: REDIRECTS_LINK_BLOCK,
            useValue: linkBlock,
        };

        const targetUrlServiceProvider: ClassProvider<RedirectTargetUrlServiceInterface> = {
            provide: REDIRECTS_TARGET_URL_SERVICE,
            useClass: TargetUrlService,
        };

        const mikroOrmModule = MikroOrmModule.forFeature([Redirect]);

        return {
            module: RedirectsModule,
            imports: [...(imports ?? []), mikroOrmModule],
            providers: [
                RedirectsResolver,
                RedirectsDependenciesResolver,
                RedirectsService,
                linkBlockProvider,
                ImportRedirectsCommand,
                targetUrlServiceProvider,
            ],
            exports: [RedirectsService, REDIRECTS_LINK_BLOCK, mikroOrmModule],
        };
    }
}
