---
"@dextinity/cms-admin": patch
---

Fix console errors in the DAM

- Opening a folder no longer updates state during render
- The file editor no longer renders the crop mask with invalid values when the crop area is disabled
- The file editor no longer passes `getOptionSelected` to the license type select
- `DamFile.image` and the duplicates of a file are now normalized in the Apollo cache, so it no longer warns about merging them
