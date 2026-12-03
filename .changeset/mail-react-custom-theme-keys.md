---
"@dextinity/mail-react": minor
---

Support custom top-level theme keys in `createTheme`

`createTheme` now accepts the top-level keys that you add to `Theme` via module augmentation, and keeps them in the theme it returns. Before, it rejected them and dropped them at runtime.

```ts
declare module "@dextinity/mail-react" {
    interface Theme {
        brand: { accent: string };
    }
}

const theme = createTheme({ brand: { accent: "#ff0000" } });
```

A custom key has no default, so it is required.
