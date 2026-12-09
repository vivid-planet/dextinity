# Field Type: Enums

## Single Enum

### Input

```typescript
import { ProductType } from "../entities/product.entity.js"; // or separate enum file

@IsNotEmpty()
@IsEnum(ProductType)
@Field(() => ProductType)
type: ProductType;

// Nullable
@IsNullable()
@IsEnum(ProductType)
@Field(() => ProductType, { nullable: true, defaultValue: null })
type?: ProductType;
```

### Filter

Each enum filter gets a **dedicated file** `dto/{enum-name}.enum-filter.ts` with a named class extending `createEnumFilter(...)`:

```typescript
// dto/product-type.enum-filter.ts
import { createEnumFilter } from "@dextinity/cms-api";
import { InputType } from "@nestjs/graphql";

import { ProductType } from "../entities/product.entity.js";

@InputType()
export class ProductTypeEnumFilter extends createEnumFilter(ProductType) {}
```

```typescript
// In filter class:
import { ProductTypeEnumFilter } from "./product-type.enum-filter.js";

@Field(() => ProductTypeEnumFilter, { nullable: true })
@ValidateNested()
@IsOptional()
@Type(() => ProductTypeEnumFilter)
type?: ProductTypeEnumFilter;
```

### Sort

Include in sort enum: `type = "type"`.

---

## Enum Array

### Input

```typescript
@IsEnum(ProductType, { each: true })
@Field(() => [ProductType], { defaultValue: [] })
types: ProductType[];
```

Enum arrays get no presence decorator. Nullable enum arrays are not supported — use an empty array instead of `null`.

### Filter

Dedicated file `dto/{enum-name}.enums-filter.ts` (note the plural `enums`) using `createEnumsFilter`:

```typescript
// dto/product-type.enums-filter.ts
import { createEnumsFilter } from "@dextinity/cms-api";
import { InputType } from "@nestjs/graphql";

import { ProductType } from "../entities/product.entity.js";

@InputType()
export class ProductTypeEnumsFilter extends createEnumsFilter(ProductType) {}
```

```typescript
// In filter class:
import { ProductTypeEnumsFilter } from "./product-type.enums-filter.js";

@Field(() => ProductTypeEnumsFilter, { nullable: true })
@ValidateNested()
@IsOptional()
@Type(() => ProductTypeEnumsFilter)
types?: ProductTypeEnumsFilter;
```

### Sort

Enum arrays are NOT sortable.

## Rules

- Import the enum from the entity file or its dedicated enum file.
- `createEnumFilter` for single enum, `createEnumsFilter` for array enum (note the 's').
- **Enum filters live in dedicated files**: `dto/{enum-name}.enum-filter.ts` / `dto/{enum-name}.enums-filter.ts` with a named `@InputType()` class `{EnumName}EnumFilter` / `{EnumName}EnumsFilter` extending the factory. Never declare the filter as an inline `const` with `typeof`.
- **Enum value convention**: Use camelCase for both keys and values, and keep each key equal to its value (e.g., `published = "published"`, `outOfStock = "outOfStock"`). Don't use PascalCase or UPPER_SNAKE_CASE.
