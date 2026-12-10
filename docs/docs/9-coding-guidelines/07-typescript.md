---
title: Typescript
sidebar_position: -5
---

Everything from [Clean Code concepts adapted for TypeScript](https://github.com/labs42io/clean-code-typescript)

## General

Prefer using an options object when the arguments' meaning isn't clear at the call site, for instance boolean flags, parameters of the same type that are easily mixed up, or optional parameters in the middle
(Explanation: [Clean Code concepts adapted for TypeScript](https://github.com/labs42io/clean-code-typescript#function-arguments-2-or-fewer-ideally))

:::warning Bad

```ts
const getSortedJobs = (orderBy: string, includeSoftDeleted: boolean, limit: number): Job[] => {};

getSortedJobs("createdAt", true, 20);
```

:::

:::tip Good

```ts
const getSortedJobs = (options: {
    orderBy: string;
    includeSoftDeleted: boolean;
    limit: number;
}): Job[] => {};

getSortedJobs({
    orderBy: "createdAt",
    includeSoftDeleted: true,
    limit: 20,
});
```

:::

Positional parameters are fine when their meaning is obvious from the function name and argument values, even with more than two parameters, e.g. `clamp(value, min, max)` or `addToCart(cart, product, quantity)`.

- Use named exports only (Exception: Default exports are allowed only if technically required)  
  **Reason:** They are harder to locate and refactor.

- Whether an import may be relative is checked by the lint rule `@dextinity/no-other-module-relative-import` (in `@dextinity/eslint-config` and `@dextinity/oxlint-config`); its autofix rewrites a reported import to `@src/…`

- Prefer async/await over callbacks

- Prefer for...of loops
  Supports all iterators, async/await, and control statements
  (See: [Should one use for-of or forEach when iterating through an array?](https://stackoverflow.com/questions/50844095/should-one-use-for-of-or-foreach-when-iterating-through-an-array/50844413#50844413))

- Use default arguments instead of short-circuiting or conditional logic

:::warning Bad

```ts
function createMicrobrewery(name) {
    const breweryName = name || "Hipster Brew Co.";
    // ...
}
```

:::

:::tip Good

```ts
function createMicrobrewery(name = "Hipster Brew Co.") {
    // ...
}
```

:::

- Prefer optional parameters (`param?: T`) over `param: T | undefined`, so callers don't have to pass `undefined` explicitly.

:::warning Bad

```ts
function formatPrice(price: number, currency: string | undefined) {
    // ...
}

formatPrice(10, undefined);
```

:::

:::tip Good

```ts
function formatPrice(price: number, currency?: string) {
    // ...
}

formatPrice(10);
```

:::

## 3rd Party NPM packages

See [Libraries and Techniques](./libraries-and-techniques)

## Further Reading / Sources

- [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html)
- [Clean Code concepts adapted for TypeScript – GitHub by labs42io](https://github.com/labs42io/clean-code-typescript#function-arguments-2-or-fewer-ideally)
- [oida.dev | TypeScript, JavaScript, Rust](https://fettblog.eu/)

## Naming Conventions

### Enums

Use `camelCase` for the **keys** and **values** of your enums.

#### Example:

```ts
enum Direction {
    north = "north",
    northEast = "northEast",
    east = "east",
    southEast = "southEast",
    south = "south",
    southWest = "southWest",
    west = "west",
    northWest = "northWest",
}
```
