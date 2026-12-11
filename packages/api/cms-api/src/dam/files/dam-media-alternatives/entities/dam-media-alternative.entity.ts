import { BaseEntity, type Ref } from "@mikro-orm/core";
import { Entity, Enum, ManyToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { Field, ID, ObjectType, registerEnumType } from "@nestjs/graphql";
import { randomUUID } from "crypto";

import { ActionLogs } from "../../../../action-logs/action-logs.decorator.js";
import { EntityInfo } from "../../../../entity-info/entity-info.decorator.js";
import { RequiredPermission } from "../../../../user-permissions/decorators/required-permission.decorator.js";
import { ScopedEntity } from "../../../../user-permissions/decorators/scoped-entity.decorator.js";
import type { FileInterface } from "../../entities/file.entity.js";
import { resolveFileEntity } from "../../entities/resolve-dam-entity.js";

export enum DamMediaAlternativeType {
    captions = "captions",
}
registerEnumType(DamMediaAlternativeType, { name: "DamMediaAlternativeType" });

@EntityInfo<DamMediaAlternative>({ name: "language", secondaryInformation: "type" })
@Entity()
@ObjectType()
@RequiredPermission("dam")
@ActionLogs()
@ScopedEntity(async (damMediaAlternative: DamMediaAlternative) => {
    const scope = (await damMediaAlternative.for.load())?.scope;
    return scope;
})
export class DamMediaAlternative extends BaseEntity {
    @PrimaryKey({ columnType: "uuid" })
    @Field(() => ID)
    id: string = randomUUID();

    @Property({ columnType: "text" })
    @Field()
    language: string;

    @Enum({ items: () => DamMediaAlternativeType })
    @Field(() => DamMediaAlternativeType)
    type: DamMediaAlternativeType;

    @ManyToOne({
        entity: () => resolveFileEntity(),
        inversedBy: (file: FileInterface) => file.alternativesForThisFile,
        deleteRule: "cascade",
        ref: true,
    })
    for: Ref<FileInterface>;

    @ManyToOne({
        entity: () => resolveFileEntity(),
        inversedBy: (file: FileInterface) => file.thisFileIsAlternativeFor,
        deleteRule: "cascade",
        ref: true,
    })
    alternative: Ref<FileInterface>;
}
