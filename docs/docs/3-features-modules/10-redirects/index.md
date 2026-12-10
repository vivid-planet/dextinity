---
title: Redirects
---

## Temporary and permanent redirects

By default, path redirects are temporary (HTTP status code 307).
Editors can additionally create permanent redirects (HTTP status code 308) once the site respects the `redirectType` of a redirect.

First, query the `redirectType` and use `permanentRedirect` for permanent redirects in the site:

```tsx title="app/[visibility]/[domain]/[language]/[[...path]]/page.tsx"
import { notFound, permanentRedirect, redirect } from "next/navigation";

const documentTypeQuery = gql`
    query DocumentType(/* ... */) {
        # ...
        redirectBySource(source: $redirectSource, sourceType: path, scope: $redirectScope) {
            target
            // highlight-next-line
            redirectType
        }
    }
`;

// ...

if (destination) {
    // highlight-start
    if (data.redirectBySource.redirectType === "permanent") {
        permanentRedirect(destination);
    } else {
        redirect(destination);
    }
    // highlight-end
}
```

Then enable the redirect type setting in the admin:

```tsx title="App.tsx"
<DextinityConfigProvider
    redirects={{
        scopeParts: ["domain"],
        // highlight-next-line
        enableRedirectType: true,
    }}
>
```

:::warning

Browsers, search engines and CDNs cache permanent redirects for a long time.
A permanent redirect that was created by mistake can't be undone for visitors who were already redirected.

:::

## Custom redirect targets

Custom redirect targets (e.g., a news site) are supported via the `customTargets` option in the API, which expects a block for each target.
In the admin, pass the same targets to `createRedirectsLinkBlock` and the resulting block to `createRedirectsPage`:

```ts title=app.module.ts
RedirectsModule.register({
    // highlight-next-line
    customTargets: { news: NewsLinkBlock },
});
```

```tsx title=RedirectsPage.tsx
const RedirectsLinkBlock = createRedirectsLinkBlock({
    // highlight-next-line
    news: NewsLinkBlock,
});

const RedirectsPage = createRedirectsPage({ linkBlock: RedirectsLinkBlock });
```

A custom target URL service is required to resolve the target URLs:

```ts title=my-redirect-target-url.service.ts
@Injectable({ scope: Scope.REQUEST })
export class MyRedirectTargetUrlService implements RedirectTargetUrlServiceInterface {
    constructor() {}

    async resolveTargetUrl(
        target: ExtractBlockData<RedirectsLinkBlock>["attachedBlocks"][number],
    ): Promise<string | undefined> {
        // Build the target URL here
    }
}
```

<details>
    <summary>Full example</summary>

```ts
import {
    ExternalLinkBlock,
    ExtractBlockData,
    InternalLinkBlock,
    PageTreeReadApiService,
    RedirectsLinkBlock,
    RedirectTargetUrlServiceInterface,
} from "@dextinity/cms-api";
import { InjectRepository } from "@mikro-orm/nestjs";
import { EntityRepository } from "@mikro-orm/postgresql";
import { Inject, Injectable, Scope } from "@nestjs/common";
import { Config } from "@src/config/config";
import { CONFIG } from "@src/config/config.module";
import { PredefinedPageType } from "@src/documents/predefined-pages/entities/predefined-page.entity";
import { PredefinedPagesService } from "@src/documents/predefined-pages/predefined-pages.service";
import { NewsLinkBlock } from "@src/news/blocks/news-link.block";
import { News } from "@src/news/entities/news.entity";
import { type PageTreeNodeScope } from "@src/page-tree/dto/page-tree-node-scope";

@Injectable({ scope: Scope.REQUEST })
export class MyRedirectTargetUrlService implements RedirectTargetUrlServiceInterface {
    constructor(
        private readonly pageTreeReadApi: PageTreeReadApiService,
        @Inject(CONFIG) private readonly config: Config,
        @InjectRepository(News) private readonly newsRepository: EntityRepository<News>,
        private readonly predefinedPagesService: PredefinedPagesService,
    ) {}

    async resolveTargetUrl(
        target: ExtractBlockData<RedirectsLinkBlock>["attachedBlocks"][number],
    ): Promise<string | undefined> {
        if (target.type === "internal") {
            const targetPageId = (target.props as ExtractBlockData<typeof InternalLinkBlock>)
                .targetPageId;
            if (targetPageId) {
                const targetPageNode = await this.pageTreeReadApi.getNode(targetPageId);

                if (!targetPageNode) {
                    return undefined;
                }

                const scope = targetPageNode.scope as PageTreeNodeScope;
                const baseUrl = this.getSiteUrl(scope);
                const path = await this.pageTreeReadApi.nodePath(targetPageNode);

                return `${baseUrl}/${scope.language}${path}`;
            }
        } else if (target.type === "external") {
            return (target.props as ExtractBlockData<typeof ExternalLinkBlock>).targetUrl;
        } else {
            const newsId = (target.props as ExtractBlockData<typeof NewsLinkBlock>).id;
            if (newsId) {
                const news = await this.newsRepository.findOne(newsId);

                if (!news) {
                    return undefined;
                }

                const scope = news.scope;
                const baseUrl = this.getSiteUrl(scope);
                const path = `${await this.predefinedPagesService.predefinedPagePath(
                    PredefinedPageType.News,
                    scope,
                )}/${news.slug}`;

                return `${baseUrl}/${scope.language}${path}`;
            }
        }
    }

    private getSiteUrl(scope: { domain: string }): string {
        const siteConfig = this.config.siteConfigs.find(
            (siteConfig) => siteConfig.scope.domain === scope.domain,
        );

        if (!siteConfig) {
            throw new Error(`Site config not found for domain: ${scope.domain}`);
        }

        return siteConfig.url;
    }
}
```

</details>

Register the service in `RedirectsModule` and pass the modules that provide its dependencies in `imports`:

```ts title=app.module.ts
RedirectsModule.register({
    // highlight-next-line
    imports: [MikroOrmModule.forFeature([News]), PredefinedPagesModule],
    customTargets: { news: NewsLinkBlock },
    // highlight-next-line
    TargetUrlService: MyRedirectTargetUrlService,
}),
```
