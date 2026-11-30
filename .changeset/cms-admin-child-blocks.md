---
"@dextinity/cms-admin": minor
---

Add `childBlocks`, `updateChildBlock`, and `childBlockList` to the block interface

The methods let code read and change the blocks a block holds without knowing how the block stores them, e.g., to change a block nested in a page's content:

- `childBlocks(state)` lists the blocks a block holds directly, with their keys and states.
- `updateChildBlock(state, key, childState)` replaces the state of one of them.
- `childBlockList` adds, removes, moves, shows, and hides the items of a blocks block or a list block, with the same defaults and `maxVisibleBlocks` limit as the block's admin component.

The blocks of `createBlocksBlock`, `createListBlock`, `createColumnsBlock`, `createCompositeBlock`, `createOneOfBlock` (only its active variant), and `createOptionalBlock` implement them. The fields of a composite block that aren't blocks of their own, such as a select, aren't child blocks.

**Example**

```ts
const { state: newState, key } = PageContentBlock.childBlockList!.insert(state, { type: "heading", index: 0 });
const heading = PageContentBlock.childBlocks!(newState).find((child) => child.key === key);
```
