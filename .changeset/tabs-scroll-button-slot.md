---
"@dextinity/admin": patch
---

Show `TabScrollButton` instead of MUI's default scroll buttons in `Tabs`

MUI 7 ignores the `ScrollButtonComponent` prop, so `Tabs` now passes the scroll button with `slots.scrollButtons`.
The `ScrollButtonComponent` prop still works.
