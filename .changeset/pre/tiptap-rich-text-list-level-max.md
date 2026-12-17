---
"@dextinity/cms-admin": patch
---

Keep the text of list items nested deeper than `listLevelMax` of the TipTap rich text block

Pasting a list nested deeper than `listLevelMax` removed the deeper items, including their text. They now move up to follow their parent item. The limit also applies to content set when loading the block. With `listLevelMax: 1`, the toolbar no longer shows the indent buttons, which could never be used.
