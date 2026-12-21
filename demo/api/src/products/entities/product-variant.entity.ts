import {
    ActionLogs,
    type BlockDataInterface,
    DamImageBlock,
    EntityInfo,
    RequiredPermission,
    RootBlock,
    RootBlockEntity,
    RootBlockType,
} from "@dextinity/cms-api";
import { Entity, ManyToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { BaseEntity, OptionalProps, type Ref } from "@mikro-orm/postgresql";
import { Field, ID, Int, ObjectType } from "@nestjs/graphql";
import { Min } from "class-validator";
import { randomUUID } from "crypto";

import { Product } from "./product.entity.js";

@RequiredPermission("products", { skipScopeCheck: true })
@ObjectType()
@Entity()
@RootBlockEntity()
@EntityInfo<ProductVariant>({ name: "name", secondaryInformation: "product.title" })
@ActionLogs()
export class ProductVariant extends BaseEntity {
    [OptionalProps]?: "createdAt" | "updatedAt";

    @PrimaryKey({ type: "uuid" })
    @Field(() => ID)
    id: string = randomUUID();

    @Property()
    @Field()
    name: string;

    @Property({ type: new RootBlockType(DamImageBlock) })
    @RootBlock(DamImageBlock)
    image: BlockDataInterface;

    @Property({ columnType: "integer" })
    @Field(() => Int)
    @Min(1)
    position: number;

    @ManyToOne(() => Product, { ref: true })
    product: Ref<Product>;

    @Property()
    @Field()
    createdAt: Date = new Date();

    @Property({ onUpdate: () => new Date() })
    @Field()
    updatedAt: Date = new Date();
}
