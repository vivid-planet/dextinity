---
"@dextinity/cms-admin": patch
---

Fix the TipTap rich text block's `listLevelMax` and toolbar button names

Pasting a list nested deeper than `listLevelMax` removed the deeper items, including their text. They now move up to follow their parent item. The limit also applies to content set when loading the block. With `listLevelMax: 1`, the toolbar no longer shows the indent buttons, which could never be used.

The toolbar's buttons and selects now have accessible names, so assistive technology can tell them apart.
