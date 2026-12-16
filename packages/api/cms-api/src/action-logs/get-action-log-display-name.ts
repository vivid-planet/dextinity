import type { AnyEntity } from "@mikro-orm/postgresql";
import type { Type } from "@nestjs/common";

import { ENTITY_INFO_METADATA_KEY, type EntityInfo } from "../entity-info/entity-info.decorator.js";
import { isEntityInfoSql } from "../entity-info/entity-info.utils.js";

export function getActionLogDisplayName(entityClass: Type<AnyEntity>, snapshot: Record<string, unknown> | undefined): string | null {
    if (!snapshot) {
        return null;
    }

    const entityInfo = Reflect.getMetadata(ENTITY_INFO_METADATA_KEY, entityClass) as EntityInfo<AnyEntity> | undefined;
    if (!entityInfo || typeof entityInfo === "string" || isEntityInfoSql(entityInfo)) {
        return null;
    }
    return getSnapshotValue(snapshot, entityInfo.name);
}

// The snapshot holds only the ID of a related entity, so a path through a relation, like `product.title`, can't be read.
function getSnapshotValue(snapshot: Record<string, unknown>, field: string): string | null {
    if (field.includes(".")) {
        return null;
    }
    const value = snapshot[field];
    if (typeof value === "string" && value.length > 0) {
        return value;
    }
    if (typeof value === "number") {
        return String(value);
    }
    return null;
}
