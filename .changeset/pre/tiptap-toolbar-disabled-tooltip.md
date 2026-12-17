---
"@dextinity/cms-admin": patch
---

Show the tooltip of disabled buttons in the TipTap rich text toolbar

Previously, the tooltip didn't appear for disabled buttons (e.g. undo when there is nothing to undo), and MUI logged a warning about a disabled `button` child every time one rendered.
