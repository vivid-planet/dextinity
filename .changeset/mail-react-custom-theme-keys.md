---
"@dextinity/mail-react": minor
---

Support custom top-level theme keys in `createTheme`

`createTheme` now accepts the top-level keys that you add to `Theme` via module augmentation, and keeps them in the theme it returns.

```ts
const theme = createTheme({
    card: { borderRadius: "8px", padding: { default: 24, mobile: 16 } },
});

declare module "@dextinity/mail-react" {
    interface Theme {
        card: { borderRadius: string; padding: ResponsiveValue };
    }
}
```
