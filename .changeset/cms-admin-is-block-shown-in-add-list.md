---
"@dextinity/cms-admin": minor
---

Add the `isBlockShownInAddList` option to `BlocksConfigProvider`

Use it to keep a block out of the add-block drawer of a blocks block and out of the options of a one-of block for a content scope.
Unlike `isBlockSupported`, the option doesn't prevent pasting the block.

**Example**

```tsx
<BlocksConfigProvider isBlockShownInAddList={(block, scope) => scope.domain === "main" || block.name !== NewsListBlock.name}>
    {/* ... */}
</BlocksConfigProvider>
```
