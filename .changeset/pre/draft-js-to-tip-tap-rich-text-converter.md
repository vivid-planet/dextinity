---
"@dextinity/cms-api": minor
---

Add `createDraftJsToTipTapRichTextConverter` to convert Draft.js content stored outside of blocks

Use it in a database migration to replace a field of `@dextinity/admin-rte` with `TipTapRichTextEditorField`. It takes the options of the field's `IsTipTapRichText` and throws if the converted content isn't valid for them:

```ts
const convert = createDraftJsToTipTapRichTextConverter({ link: UrlLinkData });
const description = await convert(manufacturer.description);
```
