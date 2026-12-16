---
"@dextinity/admin": patch
---

Keep the theme's `variantMapping` for the label of `FinalFormToggleButtonGroup`

Previously, the label replaced the `variantMapping` from the theme's `MuiTypography` default props, so variants like `list` or `listItem` rendered the wrong element when set via `slotProps.label.variant`.
