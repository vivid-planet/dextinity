import {
    ContentScope,
    DisablePermissionCheck,
    EntityInfoFullTextObject,
    EntityInfoObject,
    PaginatedEntityInfo,
    prefixFullTextCondition,
    RequestContext,
    type RequestContextInterface,
    RequiredPermission,
} from "@dextinity/cms-api";
import { EntityManager, type FilterQuery } from "@mikro-orm/postgresql";
import { Args, Int, Query, Resolver } from "@nestjs/graphql";
import { GraphQLJSONObject } from "graphql-scalars";

// The site can only build URLs for these entities, and their content is public.
const siteSearchableEntityNames = ["PageTreeNode", "News"];

@Resolver(() => EntityInfoObject)
export class SiteFullTextSearchResolver {
    constructor(private readonly entityManager: EntityManager) {}

    @Query(() => PaginatedEntityInfo)
    @RequiredPermission(DisablePermissionCheck)
    async siteFullTextSearch(
        @Args("search") search: string,
        @Args("scope", { type: () => GraphQLJSONObject }) scope: ContentScope,
        @Args("offset", { type: () => Int, defaultValue: 0 }) offset: number,
        @Args("limit", { type: () => Int, defaultValue: 10 }) limit: number,
        @RequestContext() { includeInvisiblePages }: RequestContextInterface,
    ): Promise<PaginatedEntityInfo> {
        const where: FilterQuery<EntityInfoFullTextObject> = {
            ...prefixFullTextCondition(search),
            entityName: { $in: siteSearchableEntityNames },
            // GraphQL sends the scope object with a null prototype, which breaks MikroORM's internal hasOwnProperty calls.
            scopes: { $contains: [{ ...scope }] },
            ...(includeInvisiblePages?.length ? {} : { entityInfo: { visible: true } }),
        };

        const [matches, totalCount] = await this.entityManager.findAndCount(EntityInfoFullTextObject, where, {
            offset,
            limit,
            populate: ["entityInfo"],
        });

        return new PaginatedEntityInfo(
            matches.map((match) => match.entityInfo),
            totalCount,
        );
    }
}
