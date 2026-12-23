---
"@dextinity/admin": minor
---

Provide the `selectionSize` of `CrudMoreActionsMenu` in `CrudMoreActionsMenuContext`

`CrudMoreActionsMenu` disables the overall actions passed as objects while rows are selected, but renders the ones passed as elements unchanged. An element can now read `selectionSize` from the context to disable itself as well:

```tsx
function ExportMenuItem() {
    const { selectionSize } = useContext(CrudMoreActionsMenuContext);

    return (
        <CrudMoreActionsMenuItem onClick={exportAll} disabled={selectionSize > 0}>
            <ListItemText primary="Export all" />
        </CrudMoreActionsMenuItem>
    );
}
```
