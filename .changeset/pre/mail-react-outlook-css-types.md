---
"@dextinity/mail-react": patch
---

Ship the Outlook style properties in the published types

The package adds `msoLineHeightRule` and `msoPaddingAlt` to React's `CSSProperties`, and `bgcolor` to the attributes of `<td>`. These types were not in the published package, so the inline Outlook styles that the docs ask for, such as `msoLineHeightRule: "exactly"` next to a manual `lineHeight`, caused a type error. The types now come with the package:

```tsx
<td bgcolor="#ffffff" style={{ lineHeight: "20px", msoLineHeightRule: "exactly" }}>
```
