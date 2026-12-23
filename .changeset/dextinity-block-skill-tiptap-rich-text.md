---
"@dextinity/agent-features": minor
---

Use `createTipTapRichTextBlock` instead of the deprecated `createRichTextBlock` in the `dextinity-block` skill

The skill now creates rich text blocks with the same options in the API and the admin, renders them with `renderTipTapRichText` in the site, and writes TipTap content in fixtures and migrations.
