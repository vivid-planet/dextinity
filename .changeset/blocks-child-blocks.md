---
"@dextinity/cms-admin": minor
---

Let blocks report and replace their child blocks

A tool that changes a block nested inside another one, e.g. the AI Mode's block editing, couldn't reach it: only a block's parent knows the definition of its children. Blocks now have three optional methods for this:

- `childBlocks(state)` returns the blocks directly nested in a block, each with its definition, its state, and the segment that names it among its siblings: the key of a list item, the name of a block field, the type of a one-of block's variant, or `block` for the block of an optional block.
- `replaceChildBlockState(state, segment, childState)` returns the state with the state of one child replaced, leaving the others as they are. It throws when the block has no such child, so a wrong segment doesn't pass for a successful change.
- `blockList` is set by a block holding a list of blocks that can be added, removed, reordered, shown, and hidden. It has the list's `supportedBlocks`, `minVisibleBlocks`, and `maxVisibleBlocks`, and changes the list as its Admin component does: `insert` adds a block with the default values of the additional item fields, hidden once the list shows its maximum of visible blocks; `remove`, `move`, and `setVisibility` change an item by its key. They throw when a change would show more blocks than the maximum or fewer than the minimum.

`createBlocksBlock`, `createListBlock`, `createColumnsBlock`, `createOneOfBlock`, `createOptionalBlock`, and `createCompositeBlock` implement them, so do the blocks built with them. A columns block has no `blockList`, because its layout decides the number of columns.

**Example**

```ts
const [teaser] = PageContentBlock.childBlocks?.(state) ?? [];
const title = teaser.block.childBlocks?.(teaser.state).find((child) => child.segment === "title");

const changedTeaser = teaser.block.replaceChildBlockState?.(teaser.state, "title", { ...title.state, text: "New title" });
const changedState = PageContentBlock.replaceChildBlockState?.(state, teaser.segment, changedTeaser);
```
