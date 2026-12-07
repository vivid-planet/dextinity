import { useDextinityConfig } from "../config/DextinityConfigContext";
import type { EntityMeta } from "./types";

/**
 * The key is the entity name as the API uses it: the name of the GraphQL object type, which is also the `entityName` of `@EntityInfo`, e.g. `News`, `PageTreeNode` or `DamFile`.
 * Features look up entities by this name, so an entry with a different key is never found.
 */
export type EntityMetaConfig = Record<string, EntityMeta>;

export function useEntityMetaConfig(): EntityMetaConfig {
    return useDextinityConfig().entityMeta ?? {};
}

/**
 * Returns the entry registered for `entityName` in the `entityMeta` config, or `undefined` if the project hasn't registered this entity type.
 */
export function useEntityMeta(entityName: string): EntityMeta | undefined {
    return useEntityMetaConfig()[entityName];
}
