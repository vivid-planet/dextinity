import { EntityManager, type QBFilterQuery, QueryOrder, type QueryOrderMap, raw } from "@mikro-orm/postgresql";
import { Args, Query, Resolver } from "@nestjs/graphql";

import { GetCurrentUser } from "../auth/decorators/get-current-user.decorator.js";
import { RequestContext, type RequestContextInterface } from "../common/decorators/request-context.decorator.js";
import { RequiredPermission } from "../user-permissions/decorators/required-permission.decorator.js";
import { CurrentUser, type CurrentUserPermission } from "../user-permissions/dto/current-user.js";
import type { ContentScope } from "../user-permissions/interfaces/content-scope.interface.js";
import { FullTextSearchArgs } from "./dto/full-text-search.args.js";
import { FullTextSearchResults, FullTextSearchTypeCount } from "./dto/full-text-search-results.object.js";
import { EntityInfoFullTextObject } from "./entities/entity-info-full-text.object.js";
import { type FullTextSearchRow, FullTextSnippetService } from "./full-text-snippet.service.js";
import { ANY_TERM_TSQUERY_SQL, PREFIX_TSQUERY_SQL, prefixFullTextCondition } from "./prefix-full-text-query.js";

@Resolver()
@RequiredPermission("fullTextSearch", { skipScopeCheck: true })
export class FullTextSearchResolver {
    constructor(
        private readonly entityManager: EntityManager,
        private readonly fullTextSnippetService: FullTextSnippetService,
    ) {}

    @Query(() => FullTextSearchResults)
    async myFullTextSearch(
        @Args() { search, scope, offset, limit }: FullTextSearchArgs,
        @GetCurrentUser() user: CurrentUser,
        @RequestContext() { includeInvisiblePages }: RequestContextInterface,
    ): Promise<FullTextSearchResults> {
        if (user.permissions.length === 0) {
            return { nodes: [], totalCount: 0, types: [] };
        }

        // A raw() fragment can only be used in one query, so each query gets its own condition
        const createWhere = () => buildWhere({ search, scope, permissions: user.permissions, includeInvisible: !!includeInvisiblePages?.length });

        const [rows, types] = await Promise.all([
            this.entityManager
                .createQueryBuilder(EntityInfoFullTextObject, "f")
                .join("f.entityInfo", "e")
                .select(["id", "entityName", "type", "e.name", "e.secondaryInformation", "e.visible"])
                .where(createWhere())
                .orderBy([...orderByNameMatchAndRank(search), { entityName: QueryOrder.ASC }, { id: QueryOrder.ASC }])
                .offset(offset)
                .limit(limit)
                .execute<FullTextSearchRow[]>("all"),
            this.entityManager
                .createQueryBuilder(EntityInfoFullTextObject, "f")
                .join("f.entityInfo", "e")
                .select(["type", raw(`count(*)::int AS "count"`)])
                .where(createWhere())
                .groupBy("type")
                .orderBy([{ [raw("count(*)")]: QueryOrder.DESC }, { type: QueryOrder.ASC }])
                .execute<FullTextSearchTypeCount[]>("all"),
        ]);

        return {
            nodes: await this.fullTextSnippetService.addHighlights(rows, search),
            totalCount: types.reduce((sum, { count }) => sum + count, 0),
            types,
        };
    }
}

function buildWhere({
    search,
    scope,
    permissions,
    includeInvisible,
}: {
    search: string;
    scope?: ContentScope;
    permissions: CurrentUserPermission[];
    includeInvisible: boolean;
}): QBFilterQuery<EntityInfoFullTextObject> {
    const conditions: QBFilterQuery<EntityInfoFullTextObject>[] = [permissionCondition(permissions)];

    if (scope) {
        // The view exposes a `scopes` array, so match rows whose scopes contain the requested scope. Unscoped entities are part of every scope.
        // The scope only filters the results, the permission condition decides what the user may see.
        // GraphQL sends the scope object with a null prototype, which breaks MikroORM's internal hasOwnProperty calls.
        // Spreading into a plain object fixes this. See https://github.com/mikro-orm/mikro-orm/issues/2846.
        conditions.push({ $or: [{ scopes: null }, { scopes: { $contains: [{ ...scope }] } }] });
    }

    return {
        ...prefixFullTextCondition(search),
        ...(includeInvisible ? {} : { entityInfo: { visible: true } }),
        $and: conditions,
    };
}

// Matches rows like AccessControlService.isAllowed: one of the row's scopes must lie within a content scope the user has one of the row's
// required permissions for. A wildcard dimension matches every value. Rows without a scope only need the permission.
function permissionCondition(permissions: CurrentUserPermission[]): QBFilterQuery<EntityInfoFullTextObject> {
    const contentScopesByPermission = new Map<string, ContentScope[]>();
    for (const { permission, contentScopes } of permissions) {
        contentScopesByPermission.set(permission, [...(contentScopesByPermission.get(permission) ?? []), ...contentScopes]);
    }

    // Permissions with the same content scopes share one condition, which keeps the query small
    const permissionsByContentScopes = new Map<string, string[]>();
    for (const [permission, contentScopes] of contentScopesByPermission) {
        const key = contentScopes.some(isWildcardScope) ? "*" : JSON.stringify([...new Set(contentScopes.map(stringifyScope))].sort());
        permissionsByContentScopes.set(key, [...(permissionsByContentScopes.get(key) ?? []), permission]);
    }

    const params: unknown[] = [];
    const clauses = Array.from(permissionsByContentScopes, ([key, permissions]) => {
        params.push(...permissions);
        const permissionSql = (alias: string) => `${alias}."requiredPermission" && ARRAY[${permissions.map(() => "?").join(", ")}]::text[]`;
        if (key === "*") {
            return permissionSql;
        }

        const scopeMatches = (JSON.parse(key) as string[]).map((serializedScope) => {
            const contentScope = JSON.parse(serializedScope) as Record<string, unknown>;
            const wildcardDimensions = Object.keys(contentScope).filter((dimension) => contentScope[dimension] === "*");
            const scopeWithoutWildcards = Object.fromEntries(Object.entries(contentScope).filter(([, value]) => value !== "*"));
            params.push(...wildcardDimensions, JSON.stringify(scopeWithoutWildcards));
            const rowScope = wildcardDimensions.length > 0 ? `(s.value - ARRAY[${wildcardDimensions.map(() => "?").join(", ")}]::text[])` : "s.value";
            // Like isScopeWithin, only the dimensions of the row's scope are compared
            return `${rowScope} <@ ?::jsonb`;
        });
        return (alias: string) => {
            const scopedSql =
                scopeMatches.length > 0
                    ? ` OR EXISTS (SELECT 1 FROM jsonb_array_elements(${alias}."scopes") AS s WHERE ${scopeMatches.join(" OR ")})`
                    : "";
            return `(${permissionSql(alias)} AND (${alias}."scopes" IS NULL${scopedSql}))`;
        };
    });

    return {
        [raw((alias) => `(${clauses.map((clause) => clause(alias)).join(" OR ")})`, params)]: true,
    };
}

function isWildcardScope(contentScope: ContentScope): boolean {
    return Object.values(contentScope).every((value) => value === "*");
}

function stringifyScope(contentScope: ContentScope): string {
    return JSON.stringify(Object.fromEntries(Object.entries(contentScope).sort(([a], [b]) => a.localeCompare(b))));
}

// Orders by how well the name matches (exact name, all terms, some terms), then by rank and by the length of the name.
// Weights are D, C, B, A. Normalization 1 divides the rank by 1 + log(document length), so long texts don't win by repetition.
function orderByNameMatchAndRank(search: string): QueryOrderMap<EntityInfoFullTextObject>[] {
    const nameVector = `to_tsvector('simple', e."name")`;

    return [
        { [raw(`lower(e."name") = lower(btrim(?))`, [search])]: QueryOrder.DESC },
        { [raw(`${nameVector} @@ ${PREFIX_TSQUERY_SQL}`, [search])]: QueryOrder.DESC },
        { [raw(`${nameVector} @@ ${ANY_TERM_TSQUERY_SQL}`, [search])]: QueryOrder.DESC },
        { [raw(`ts_rank('{0.1,0.2,0.4,1.0}', f."fullText", ${PREFIX_TSQUERY_SQL}, 1)`, [search])]: QueryOrder.DESC },
        { [raw(`length(e."name")`)]: QueryOrder.ASC },
    ];
}
