---
"@dextinity/admin": patch
---

Fix React warning about the `slotProps` prop when `RouterTabs` shows scroll buttons

`TabScrollButton` passed the `slots` and `slotProps` it receives from MUI's `Tabs` on to the button element.
