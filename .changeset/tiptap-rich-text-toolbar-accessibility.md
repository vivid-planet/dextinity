---
"@dextinity/cms-admin": patch
---

Make the toolbar of the TipTap rich text block usable with assistive technology and the keyboard

Screen readers announced most toolbar buttons and both selects without a name, and didn't tell whether a formatting button such as bold was on. The buttons and selects now have names, toggle buttons report whether they are pressed, and every toolbar button and the placeholder menu also work with the keyboard.
