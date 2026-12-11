---
"@dextinity/cms-api": minor
---

Export `prefixFullTextCondition`

It matches the full text like `myFullTextSearch` does, with the last word as a prefix, so `Navig` finds `Navigation`. Use it in your own full text resolvers, e.g. for a site search, instead of MikroORM's `$fulltext` operator, which only matches whole words:

```ts
const where: FilterQuery<EntityInfoFullTextObject> = {
    ...prefixFullTextCondition(search),
    entityName: { $in: ["PageTreeNode", "News"] },
};
```
