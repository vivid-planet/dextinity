---
"@dextinity/admin": patch
---

Stop the warning about a spread `key` in the default rows of `Table` and `TableDndOrder`

A custom `renderTableRow` that spreads its props into a row component gets the same warning. To avoid it, pass `key` directly:

```tsx
renderTableRow={({ key, ...props }) => <MyTableRow key={key} {...props} />}
```
