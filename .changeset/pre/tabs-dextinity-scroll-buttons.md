---
"@dextinity/admin": patch
---

Show the Dextinity scroll buttons in `Tabs`

`Tabs` passed `TabScrollButton` through MUI's deprecated `ScrollButtonComponent` prop, which MUI 7 ignores, so it showed MUI's default scroll buttons.
To use a different scroll button component, set `slots.scrollButtons`.
