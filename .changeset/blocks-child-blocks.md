---
"@dextinity/cms-admin": minor
---

Let blocks report and replace their child blocks

A tool that changes a block nested inside another one, e.g. the AI Mode's block editing, couldn't reach it: only a block's parent knows the definition of its children. Blocks now have an optional method for this, `getChildren(state)`. It returns the blocks directly nested in a block, with the operations that change them. Every operation starts from the given state and returns the new state of the block:

- Each child has its definition, its state, and the segment that names it among its siblings: the key of a list item or a column, the name of a block field, the type of a one-of block's variant, or `block` for the block of an optional block. `replaceState(childState)` replaces the child's state, leaving the other children as they are.
- The item of a list that can be added to, removed from, reordered, shown, and hidden has a `listItem` with its `type` and `visible`, and `remove()`, `move(index)`, and `setVisibility(visible)`.
- Such a list has a `list` beside its children, with its `supportedBlocks`, `minVisibleBlocks`, and `maxVisibleBlocks`, and `insert({ type, state, index })`, which adds a block with the default values of the additional item fields, hidden once the list shows its maximum of visible blocks.

The list operations change the list as its Admin component does, and throw when a change would show more blocks than the maximum or fewer than the minimum.

`createBlocksBlock`, `createListBlock`, `createColumnsBlock`, `createOneOfBlock`, `createOptionalBlock`, and `createCompositeBlock` implement it, so do the blocks built with them. The columns of a columns block aren't list items, because its layout decides their number.

**Example**

```ts
const teaser = PageContentBlock.getChildren?.(state).children.find((child) => child.segment === teaserKey);
const title = teaser?.block.getChildren?.(teaser.state).children.find((child) => child.segment === "title");

const changedState = title && teaser?.replaceState(title.replaceState({ ...(title.state as object), text: "New title" }));
const stateWithoutTeaser = teaser?.listItem?.remove();
```
