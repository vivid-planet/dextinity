# Generate: Entity

Write the entity file only when working from a user description and no entity file exists. The resolver and DTOs are then derived from this file. File location: `{module}/entities/{entity-name}.entity.ts`.

## Imports

```typescript
import { type BlockDataInterface, DamImageBlock, RootBlock, RootBlockEntity, RootBlockType } from "@dextinity/cms-api";
import { Entity, Enum, ManyToMany, ManyToOne, OneToMany, OneToOne, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { BaseEntity, Collection, OptionalProps, type Ref, types } from "@mikro-orm/postgresql";
import { Field, Float, ID, Int, ObjectType, registerEnumType } from "@nestjs/graphql";
import { randomUUID } from "crypto";
import { GraphQLLocalDate } from "graphql-scalars";

import { ProductCategory } from "./product-category.entity.js";
```

- Decorators come from `@mikro-orm/decorators/legacy`, not from `@mikro-orm/postgresql` or `@mikro-orm/core`.
- Relative imports and `@src/...` imports end in `.js` (ESM): `import { DamFile } from "@src/dam/entities/dam-file.entity.js";`.
- Import only what the entity uses.

## Class skeleton

```typescript
@ObjectType()
@Entity()
export class Product extends BaseEntity {
    [OptionalProps]?: "createdAt" | "updatedAt" | "status";

    @PrimaryKey({ type: "uuid" })
    @Field(() => ID)
    id: string = randomUUID();

    // fields ...

    @Property({ columnType: "timestamp with time zone" })
    @Field()
    createdAt: Date = new Date();

    @Property({ columnType: "timestamp with time zone", onUpdate: () => new Date() })
    @Field()
    updatedAt: Date = new Date();
}
```

- Always extend `BaseEntity` and add `id`, `createdAt` and `updatedAt`.
- `[OptionalProps]` lists every property that has a TS default (`createdAt`, `updatedAt`, enums or booleans with a default). Without it, `entityManager.create()` requires these properties.
- Never use DB defaults (`default`, `defaultRaw`). Set the default as a TS initializer.

## Scalars

```typescript
@Property({ columnType: "text" })
@Field()
title: string;

@Property({ columnType: "text", nullable: true })
@Field({ nullable: true })
description?: string = undefined;

@Property({ type: types.integer })
@Field(() => Int)
soldCount: number;

@Property({ type: types.double, nullable: true })
@Field(() => Float, { nullable: true })
price?: number = undefined;

@Property({ type: types.boolean })
@Field()
inStock: boolean = true;

// Date only, stored as "YYYY-MM-DD"
@Property({ type: types.date, nullable: true })
@Field(() => GraphQLLocalDate, { nullable: true })
availableSince?: string = undefined;

// Date and time
@Property({ columnType: "timestamp with time zone", nullable: true })
@Field({ nullable: true })
lastCheckedAt?: Date = undefined;
```

- Strings: always `columnType: "text"`, never `varchar` or `length`. If the user wants a maximum length, add `@MaxLength(N)` to the input DTO only (see [field-01-scalar.md](field-01-scalar.md)).
- Numbers: always set `Int` or `Float` in `@Field`. Without it GraphQL uses `Float`.
- Nullable fields: `nullable: true` in both decorators, `?` on the property, and `= undefined` as initializer.
- JSON: `@Property({ type: "json" })`. On PostgreSQL, MikroORM creates a `jsonb` column for it. See [field-05-json-embedded.md](field-05-json-embedded.md) for typed JSON objects and `@Embedded()`.

## Enums

Define the enum in the entity file, or in its own `{enum-name}.enum.ts` file when other entities use it too. Keys equal values, both in camelCase:

```typescript
export enum NewsCategory {
    events = "events",
    company = "company",
    awards = "awards",
}
registerEnumType(NewsCategory, { name: "NewsCategory" });

// In the entity:
@Enum({ items: () => NewsCategory })
@Field(() => NewsCategory)
category: NewsCategory;

@Enum({ items: () => NewsStatus })
@Field(() => NewsStatus)
status: NewsStatus = NewsStatus.active;

@Enum({ items: () => ProductType, nullable: true })
@Field(() => ProductType, { nullable: true })
productType?: ProductType = undefined;

@Enum({ items: () => ProductType, array: true })
@Field(() => [ProductType])
additionalTypes: ProductType[] = [];
```

## Relations

Relations get no `@Field`. The resolver exposes every relation with a `@ResolveField` (see [field-03-relation.md](field-03-relation.md)).

```typescript
// ManyToOne — required
@ManyToOne(() => Product, { ref: true })
product: Ref<Product>;

// ManyToOne — nullable
@ManyToOne(() => ProductCategory, { nullable: true, ref: true })
category?: Ref<ProductCategory> = undefined;

// OneToMany — inverse side of a ManyToOne on the child
@OneToMany(() => Product, (product) => product.category)
products = new Collection<Product>(this);

// OneToMany — nested children that only exist with the parent (relation rule R5)
@OneToMany(() => ProductVariant, (variant) => variant.product, { orphanRemoval: true })
variants = new Collection<ProductVariant>(this);

// ManyToMany — owning side
@ManyToMany(() => ProductTag, "products", { owner: true })
tags = new Collection<ProductTag>(this);

// ManyToMany — inverse side, on ProductTag
@ManyToMany(() => Product, (product) => product.tags)
products = new Collection<Product>(this);

// OneToOne — owning side
@OneToOne(() => ProductStatistics, { inversedBy: "product", owner: true, ref: true, nullable: true })
statistics?: Ref<ProductStatistics> = undefined;

// OneToOne — inverse side, on ProductStatistics
@OneToOne(() => Product, { mappedBy: "statistics", orphanRemoval: true })
product: Ref<Product>;
```

- A join entity for a ManyToMany with extra fields (relation rule R4) is a separate entity with two `ManyToOne` relations, `deleteRule: "cascade"`, and a `OneToMany` with `orphanRemoval: true` on each side.
- When adding a relation to an existing entity, also add the inverse side there if the user wants to navigate the relation from that entity.

## Blocks

Add `@RootBlockEntity()` to the class when the entity has at least one block field:

```typescript
@ObjectType()
@Entity()
@RootBlockEntity()
export class ProductVariant extends BaseEntity {
    // ...
    @Property({ type: new RootBlockType(DamImageBlock) })
    @RootBlock(DamImageBlock)
    image: BlockDataInterface;
}
```

Block fields get no `@Field`. The resolver exposes them with a `@ResolveField` (see [field-04-block.md](field-04-block.md)).

## Position, slug and scope

- **Position:** `@Property({ columnType: "integer" })`, `@Field(() => Int)` and `@Min(1)` from `class-validator` on `position: number`. See [feature-01-position.md](feature-01-position.md).
- **Slug:** `@Property({ columnType: "text", unique: true })` on `slug: string`. For a scoped entity, leave out `unique: true`, because each scope can use the same slug. See [feature-04-slug.md](feature-04-slug.md).
- **Scope:** add the scope field and `@ScopedEntity` as shown in [feature-05-scope.md](feature-05-scope.md).

## Rules

- Register the new entity in `MikroOrmModule.forFeature([...])` of its module (Step 5).
- Create the migration for the new table (Step 7).
