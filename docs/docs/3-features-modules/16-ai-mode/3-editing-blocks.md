---
title: Editing Blocks with the AI Mode
---

# Editing blocks

`createAiModeEditBlocksTool` creates a tool that changes any block below its root blocks outside a form, e.g. the content, the stage, and the SEO settings of a page. It inserts, removes, moves, hides, and shows the blocks of a list, and updates the fields of any block, however deeply it is nested. The changes are unsaved, like changes the user made by hand, and the user still saves the document. It is a host tool rather than a tool of the MCP server, because it changes the state of the editor, which only the admin has.

Add it to the tools of the toolset, next to a tool that reports the routes of the blocks, e.g. with `summarizeBlockStateForAiMode`:

```tsx
createAiModeEditBlocksTool({
    name: "edit_footer_blocks",
    description:
        "Change the footer of the current content scope: insert, update, remove, move, hide, and show its blocks.",
    contentName: "the footer",
    stateToolName: "get_footer_state",
    roots: [{ name: "content", block: FooterContentBlock, schemaBlockName: "FooterContent" }],
    isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
    blockContext,
    getStates: () => ({ content: latestStateRef.current.content }),
    updateStates: (changedStates) => setState((previous) => ({ ...previous, ...changedStates })),
});

// In the state tool, the routes of the blocks start with the root's name
summarizeBlockStateForAiMode(FooterContentBlock, state.content, { route: "content" });
```

- `roots` names each root block with its name in block-meta (`schemaBlockName`), where the agent starts to look up the schemas. Pass it rather than relying on the admin block's `name`, which differs for some blocks.
- `stateToolName` is the tool that reports the routes, to which the descriptions and errors refer the agent.
- `isBlockInsertable` narrows the blocks an insertion may add, e.g. to those `isBlockSupported` allows in the content scope.
- `getStates` returns the latest states of the roots, e.g. from a ref, rather than those of a render (see [Batches](#batches)).
- `updateStates` applies the changed roots in one update, so that the content is marked as changed once, and the preview refreshes once.

The block fields of a form are changed the same way, with `edit_<entity>_form_blocks` of `AiModeFormToolset`.

Demo's footer and welcome email editors hold a block state of their own and use it this way, see `demo/admin/src/footer/EditFooterPage.tsx` and `demo/admin/src/welcomeEmail/EditWelcomeEmailPage.tsx`.

The editor of a page tree document gets the tool with `useAiModePageTreeDocumentToolset` (see [Page tree documents](./2-toolsets.md#page-tree-documents)).

## The shape of a block

The agent passes a block's fields in the shape the block is **saved** in, the `inputFields` that `get_block_schema` of the MCP server describes. `output2State` converts it into the editor's state. It is async and needs a `BlockContext`, because it also resolves references, e.g. it loads the DAM file for a `damFileId`.

The wrong schema is easy to get, because a block's type on the page isn't its name in block-meta, and the name that suggests itself is often another block: `media` is `StandaloneMedia` rather than `Media`, and `image` is `DamImage`. The tool therefore tells the agent where to start: each root names its block-meta name, and the schema of a nested block is found by following the route through the `inputFields`, never by guessing the name from the type.

## Routes

A block is addressed by its **route**: the root's name, followed by the segments that lead to the block, e.g. `content/<key>/items/<key>`. Each segment names a child the way its parent reports it: the key of a list item or a column, the name of a block field, the type of a one-of block's variant, or `block` below an optional block. The state tool reports the route of every block in a list; below one, the agent continues with the field names of the block's saved shape.

A key alone isn't enough, because it is unique only within its list, and the definition of a nested block is known only to its parent. The blocks therefore report their children and replace a child's state themselves (`children` of a block), and a list of blocks adds, removes, reorders, shows, and hides its items itself, as its admin component does. The blocks of the block factories implement this. A block written without them reports no children unless it implements `children` itself, and the blocks inside it are changed by updating it as a whole.

A route that doesn't resolve fails and names the children of the last block it reached. A route that names a field of a block rather than a child fails and tells the agent to update the block with the field in its props. A route uses keys rather than indexes, because an index from an earlier summary goes stale as soon as anything else changes the list, and would silently pick a block the agent didn't mean.

## Batches

The tool takes a list of operations, because one request ("remove the intro, add a button at the end, and move the gallery up") is usually several, and splitting it across calls makes the positions in it stale. The operations are applied **in order**, each one seeing the content as the preceding ones left it. A later operation can't address a block the batch inserted, because its key is generated on insertion; the result reports the routes of the inserted blocks.

A batch is **all or nothing**. The tool checks every operation against a working copy of the roots first, and applies the changed roots only if all of them succeed. An operation that fails rejects the whole batch, names its position, and leaves the content unchanged: apart from not saving, there is no undo, so a half-applied batch would leave the user to repair it by hand. Warnings aren't failures: an inserted block that reports itself invalid is still inserted, as when the user adds an empty one.

The conversions are awaited and can query the API, and the user can keep typing meanwhile, or open another page. Before the batch is applied, the tool therefore checks with `getStates` that the roots the batch changes are still the states it was planned against, and otherwise rejects the batch and asks the agent to read the state again. Applying it anyway would overwrite the user's edits, or change another page.

## What is validated, and where

- **The block type** of an insertion is checked against the list's supported blocks, narrowed by `isBlockInsertable`, as in the admin's own block picker. Blocks already in the content can still be updated whatever their type.
- **The block's own fields** are checked by converting the result back. A block keeps the fields it declares and drops the rest, so a field from the wrong block's schema would be lost while the tool reports success. The tool compares the fields passed in with those that come back, and the error names the fields the block has. Blocks nested inside the block aren't checked.
- **`isValid`** of the block is reported as a warning, never as a failure.
- **The API's block input validators** are the final check, when the user saves. There is no validation-only endpoint.

## Updates

Fields left out of an update keep their current value, nested fields included, so the agent can change a headline without restating the block's layout and media. A list is replaced as a whole, which is also the only way to shorten one. The tool therefore tells the agent to update the block closest to the change.

The `attachedBlocks` of a one-of block, e.g. a link, are merged by their type instead: the types the agent leaves out are kept. When the user switches the type by hand, the admin keeps the content of the other types, so that switching back restores it, and the agent's switch keeps it the same way. To switch to a type the block has no attached block of yet, the agent passes one with the new `activeType`.

To merge, the block's current state is converted to the saved shape, the agent's fields are merged in, and the result is converted back. Starting from the editor's state rather than the saved document keeps the user's unsaved changes to other fields. An updated block keeps its key, position, and visibility.

An optional block that was never turned on, such as the Open Graph image of the SEO settings, starts from the block's default values: the agent turns it on by updating the optional block with `visible` and fills it in through `block`.

## Insertions

An inserted block starts from the block's default values, with the agent's fields merged in. Without that, a field the agent leaves out stays empty instead of taking its default, e.g. the aspect ratio of an image. The list gives the block the default values of its additional item fields, as the admin's own "add block" does. An inserted block slides in like one the user added, so the change is as noticeable.

A list whose blocks are all of one type takes no `type`.

## Positions and visibility

A move's `index` is the position in the **resulting** order, so `0` moves the block to the top and `from + 1` moves it one down. That is the position the agent reads back off the summary afterwards. An index out of range is clamped to the last position, so "move it to the bottom" doesn't require the agent to know the number of blocks. An insertion without `index` appends.

`show` and `hide` set the block's visibility, the same flag as the toggle in the block list. They are operations of their own rather than a field of `update`, because they need no fields and work for any block type, including one whose fields the agent couldn't build.

A list's `minVisibleBlocks` and `maxVisibleBlocks` are kept, as in the admin. A list that shows a single block, such as a stage, inserts a block hidden while another one is visible, as the admin's own "add block" does, and the result warns about it. A `show` that would exceed the maximum, or a `hide` or `remove` that would go below the minimum, fails and tells the agent to make room in a preceding operation of the same batch.

A move to the current position, a `show` of a visible block, and a `hide` of a hidden one change nothing, and a batch of only such operations doesn't mark the content as changed. The results report where the block was and whether it was visible, so the agent sees that its request was already the case.

A removal has no undo, unlike the admin's own deletion with its snackbar; leaving the page without saving still discards it.

## Limits

The columns of a columns block can be updated, but not inserted, removed, moved, shown, or hidden, because its layout decides their number; the agent changes the layout by updating the columns block. A block nested in the inactive variant of a one-of block can only be reached once the variant is selected.
