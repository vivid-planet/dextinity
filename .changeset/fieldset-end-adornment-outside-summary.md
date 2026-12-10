---
"@dextinity/admin": patch
---

Render the `endAdornment` of `FieldSet` outside the summary button

Previously, a button passed as `endAdornment` (e.g., `IconButton` or `Button`) was rendered inside the accordion's summary button.
This was invalid HTML, caused a "`<button>` cannot be a descendant of `<button>`" warning, and a click on the adornment also toggled the `FieldSet`.

The `endAdornment` is now a sibling of the summary, wrapped together with it in the new `header` slot.
