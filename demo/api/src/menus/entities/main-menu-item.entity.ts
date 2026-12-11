import {
    ActionLogs,
    type BlockDataInterface,
    EntityInfo,
    RequiredPermission,
    RootBlock,
    RootBlockDataScalar,
    RootBlockEntity,
    RootBlockType,
    ScopedEntity,
} from "@dextinity/cms-api";
import { Entity, OneToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { BaseEntity, OptionalProps } from "@mikro-orm/postgresql";
import { Field, ID, ObjectType } from "@nestjs/graphql";
import { RichTextBlock } from "@src/common/blocks/rich-text.block.js";
import { PageTreeNode } from "@src/page-tree/entities/page-tree-node.entity.js";
import { randomUUID } from "crypto";

@Entity()
@ObjectType()
@RootBlockEntity()
@RequiredPermission("pageTree")
@ScopedEntity("node.scope")
@EntityInfo<MainMenuItem>({ name: "node.name" })
@ActionLogs()
export class MainMenuItem extends BaseEntity {
    [OptionalProps]?: "createdAt" | "updatedAt";

    @PrimaryKey({ columnType: "uuid" })
    @Field(() => ID)
    id: string = randomUUID();

    @OneToOne({ joinColumn: "nodeId", deleteRule: "CASCADE" })
    @Field(() => PageTreeNode)
    node: PageTreeNode;

    @Property({ type: new RootBlockType(RichTextBlock), nullable: true })
    @RootBlock(RichTextBlock)
    @Field(() => RootBlockDataScalar(RichTextBlock), { nullable: true })
    content: BlockDataInterface | null;

    @Property({
        columnType: "timestamp with time zone",
    })
    @Field()
    createdAt: Date = new Date();

    @Property({
        columnType: "timestamp with time zone",
        onUpdate: () => new Date(),
    })
    @Field()
    updatedAt: Date = new Date();
}
