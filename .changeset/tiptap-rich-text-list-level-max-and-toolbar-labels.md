---
"@dextinity/cms-admin": patch
---

Fix the TipTap rich text block's `listLevelMax` and toolbar button names

Pasting a list nested deeper than `listLevelMax` removed the deeper items, including their text. They now move up to follow their parent item. The limit also applies to content set when loading the block.

The toolbar's buttons now have accessible names, so assistive technology can tell them apart.
