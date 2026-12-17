---
"@dextinity/cms-api": patch
---

Say what is invalid in the validation error of the content of a TipTap rich text block

The error used to read "tipTapContent must be valid TipTap JSON content" for every problem. It now names the problem, e.g. a document without content, an empty text node, or a text block, mark, placeholder, or child block that the rich text doesn't support, and shows what a valid empty rich text looks like.
