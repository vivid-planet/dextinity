# Field Type: Blocks (CMS Content)

Block fields use `@RootBlock(BlockType)` decorator and store structured content data.

> **Note**: Create/update handling for blocks lives inline in the **resolver's mutations**. The resolver injects `BlocksTransformerService` for the
> block `@ResolveField`. See [gen-00-resolver.md](gen-00-resolver.md).

## Input

```typescript
import { BlockInputInterface, DamImageBlock, PartialType, RootBlockInputScalar, isBlockInputInterface } from "@dextinity/cms-api";
import { Transform } from "class-transformer";
import { IsNotEmpty, ValidateNested } from "class-validator";

// In input class:
@IsNotEmpty()
@Field(() => RootBlockInputScalar(DamImageBlock))
@Transform(({ value }) => (isBlockInputInterface(value) ? value : DamImageBlock.blockInputFactory(value)), { toClassOnly: true })
@ValidateNested()
image: BlockInputInterface;
```

The 4-decorator pattern is always the same:

1. `@Field(() => RootBlockInputScalar(BlockType))`
2. `@Transform(({ value }) => (isBlockInputInterface(value) ? value : BlockType.blockInputFactory(value)), { toClassOnly: true })`
3. `@ValidateNested()`
4. `image: BlockInputInterface;`

## Filter / Sort

Block fields are **NOT included** in filter or sort.

## Resolver — Create Mutation

```typescript
const { image: imageInput, ...assignInput } = input;
const entity = this.entityManager.create(Entity, {
    ...assignInput,
    image: imageInput.transformToBlockData(),
});
```

## Resolver — Update Mutation

```typescript
const { image: imageInput, ...assignInput } = input;
entity.assign({ ...assignInput });
if (imageInput) {
    entity.image = imageInput.transformToBlockData();
}
```

## ResolveField

The resolver injects `BlocksTransformerService` and transforms the block field:

```typescript
import { BlocksTransformerService, DamImageBlock, RootBlockDataScalar } from "@dextinity/cms-api";

// In resolver constructor:
private readonly blocksTransformer: BlocksTransformerService,

// ResolveField:
@ResolveField(() => RootBlockDataScalar(DamImageBlock))
async image(@Parent() entity: Entity): Promise<object> {
    return this.blocksTransformer.transformToPlain(entity.image);
}
```

## Rules

- Always destructure block fields from input before spreading (in the resolver's mutations).
- `BlocksTransformerService` is injected in the **resolver** constructor.
- Common block types: `DamImageBlock`, `DamFileBlock`, custom `*Block` types from the project.
