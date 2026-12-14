import { EntityManager, type QBFilterQuery, QueryOrder, type QueryOrderMap, raw } from "@mikro-orm/postgresql";
import { Args, Query, Resolver } from "@nestjs/graphql";

import { GetCurrentUser } from "../auth/decorators/get-current-user.decorator.js";
import { RequestContext, type RequestContextInterface } from "../common/decorators/request-context.decorator.js";
import { RequiredPermission } from "../user-permissions/decorators/required-permission.decorator.js";
import { CurrentUser, type CurrentUserPermission } from "../user-permissions/dto/current-user.js";
import type { ContentScope } from "../user-permissions/interfaces/content-scope.interface.js";
import { FullTextSearchArgs } from "./dto/full-text-search.args.js";
import { FullTextSearchResults, FullTextSearchTypeCount } from "./dto/full-text-search-results.object.js";
import { FullTextSearchType } from "./dto/full-text-search-type.object.js";
import { EntityInfoFullTextObject } from "./entities/entity-info-full-text.object.js";
import { FullTextSearchService } from "./full-text-search.service.js";
import { type FullTextSearchRow, FullTextSnippetService } from "./full-text-snippet.service.js";
import { ANY_TERM_TSQUERY_SQL, PREFIX_TSQUERY_SQL, prefixFullTextCondition } from "./prefix-full-text-query.js";

@Resolver()
@RequiredPermission("fullTextSearch", { skipScopeCheck: true })
export class FullTextSearchResolver {
    constructor(
        private readonly entityManager: EntityManager,
        private readonly fullTextSnippetService: FullTextSnippetService,
        private readonly fullTextSearchService: FullTextSearchService,
    ) {}

    @Query(() => [FullTextSearchType], { description: "All types the current user may search, whether they have results or not" })
    myFullTextSearchTypes(@GetCurrentUser() user: CurrentUser): FullTextSearchType[] {
        return this.fullTextSearchService.getFullTextSearchTypes([...new Set(user.permissions.map(({ permission }) => permission))]);
    }

    @Query(() => FullTextSearchResults)
    async myFullTextSearch(
        @Args() { search, scope, types, offset, limit }: FullTextSearchArgs,
        @GetCurrentUser() user: CurrentUser,
        @RequestContext() { includeInvisiblePages }: RequestContextInterface,
    ): Promise<FullTextSearchResults> {
        if (user.permissions.length === 0) {
            return { nodes: [], totalCount: 0, types: [] };
        }

        // A raw() fragment can only be used in one query, so each query gets its own condition
        const createWhere = () => buildWhere({ search, scope, permissions: user.permissions, includeInvisible: !!includeInvisiblePages?.length });

        const [rows, typeCounts] = await Promise.all([
            this.entityManager
                .createQueryBuilder(EntityInfoFullTextObject, "f")
                .join("f.entityInfo", "e")
                .select(["id", "entityName", "type", "e.name", "e.secondaryInformation", "e.visible"])
                .where({ ...createWhere(), ...(types ? { type: { $in: types } } : {}) })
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
            totalCount: typeCounts.filter(({ type }) => !types || types.includes(type)).reduce((sum, { count }) => sum + count, 0),
            types: typeCounts,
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
        // Entities whose scope has fewer dimensions, such as DAM files scoped by domain only, are part of every scope that contains theirs.
        // The scope only filters the results, the permission condition decides what the user may see.
        // GraphQL sends the scope object with a null prototype, which breaks MikroORM's internal hasOwnProperty calls.
        // Spreading into a plain object fixes this. See https://github.com/mikro-orm/mikro-orm/issues/2846.
        conditions.push({
            $or: [
                { scopes: null },
                { scopes: { $contains: [{ ...scope }] } },
                // An entity with several scopes matches when one of them lies within the requested scope, which MikroORM's operators can't express
                {
                    [raw(
                        (alias) => `EXISTS (SELECT 1 FROM jsonb_array_elements(${alias}."scopes") AS s WHERE ?::jsonb @> s.value)`,
                        [JSON.stringify(scope)],
                    )]: true,
                },
            ],
        });
    }

    return {
        ...prefixFullTextCondition(search),
        ...(includeInvisible ? {} : { entityInfo: { visible: true } }),
        $and: conditions,
    };
}

// Matches rows like AccessControlService.isAllowed: one of the row's scopes must lie within a content scope the user has one of the row's
// required permissions for. Rows without a scope only need the permission.
function permissionCondition(permissions: CurrentUserPermission[]): QBFilterQuery<EntityInfoFullTextObject> {
    const contentScopesByPermission = new Map<string, Set<string>>();
    for (const { permission, contentScopes } of permissions) {
        const serializedContentScopes = contentScopesByPermission.get(permission) ?? new Set();
        for (const contentScope of contentScopes) {
            serializedContentScopes.add(stringifyScope(contentScope));
        }
        contentScopesByPermission.set(permission, serializedContentScopes);
    }

    // Permissions with the same content scopes share one condition, which keeps the query small
    const permissionsByContentScopes = new Map<string, { permissions: string[]; contentScopes: string[] }>();
    for (const [permission, serializedContentScopes] of contentScopesByPermission) {
        const contentScopes = [...serializedContentScopes].sort();
        const key = JSON.stringify(contentScopes);
        const group = permissionsByContentScopes.get(key) ?? { permissions: [], contentScopes };
        group.permissions.push(permission);
        permissionsByContentScopes.set(key, group);
    }

    const params: unknown[] = [];
    const clauses = Array.from(permissionsByContentScopes.values(), ({ permissions, contentScopes }) => {
        params.push(...permissions, ...contentScopes);
        const permissionPlaceholders = permissions.map(() => "?").join(", ");
        // Like isScopeWithin, every dimension of the row's scope must be "*" or equal in the content scope, where a missing value equals null
        const scopeMatches = contentScopes.map(
            () =>
                `NOT EXISTS (SELECT 1 FROM jsonb_each(s.value) AS d WHERE coalesce(?::jsonb -> d.key, 'null'::jsonb) NOT IN ('"*"'::jsonb, d.value))`,
        );
        return (alias: string) => {
            const scopedSql =
                scopeMatches.length > 0
                    ? ` OR EXISTS (SELECT 1 FROM jsonb_array_elements(${alias}."scopes") AS s WHERE ${scopeMatches.join(" OR ")})`
                    : "";
            return `(${alias}."requiredPermission" && ARRAY[${permissionPlaceholders}]::text[] AND (${alias}."scopes" IS NULL${scopedSql}))`;
        };
    });

    return {
        [raw((alias) => `(${clauses.map((clause) => clause(alias)).join(" OR ")})`, params)]: true,
    };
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
