---
"@dextinity/admin": patch
"@dextinity/admin-date-time": patch
"@dextinity/admin-rte": patch
---

Stop passing props that aren't HTML attributes to DOM elements

React warned about them, and some ended up in the DOM, for instance `meta="[object Object]"` on `FinalFormRangeInput`. Affected are `FinalFormAutocomplete` (`InputProps`, `InputLabelProps`), `AsyncAutocompleteField` (`clearable`), `Tab` (`forceRender`), and `FinalFormFileSelect`, `FinalFormRangeInput`, `FinalFormDateTimePicker` and the field of `createFinalFormRte` (`fullWidth` set on `Field`).

The `clearable` prop of `AsyncAutocompleteField` never had an effect and is now deprecated. The field is clearable unless it's required, disabled or read-only.
