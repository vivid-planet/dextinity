---
"@dextinity/cms-admin": patch
---

Prevent a crash in `createRichTextBlock` when pasting HTML that contains no content

Pasting HTML without text, for instance an empty table cell or a clipboard fragment holding only a `<meta>` tag, threw `Cannot read properties of undefined (reading 'getLength')`. The paste is now ignored.
