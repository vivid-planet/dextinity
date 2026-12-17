---
"@dextinity/admin": patch
---

Stop `Select` from passing the `notched` prop to the DOM

With `displayEmpty`, MUI's `Select` passed `notched` to the `InputBase` set by the theme, which caused a React warning.
