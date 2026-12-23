---
"@dextinity/admin-rte": minor
"@dextinity/cms-admin": minor
"@dextinity/cms-api": minor
"@dextinity/mail-react": minor
---

Deprecate `@dextinity/admin-rte` and `createRichTextBlock`

They are based on Draft.js, which is no longer maintained, and will be removed in a future major version. Use `TipTapRichTextEditor` and `TipTapRichTextEditorField` from `@dextinity/admin` instead of `@dextinity/admin-rte`, and `createTipTapRichTextBlock` instead of `createRichTextBlock`.
