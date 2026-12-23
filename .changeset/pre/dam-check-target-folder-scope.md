---
"@dextinity/cms-api": patch
---

Prevent moving DAM files and folders into a folder of another scope

The `updateDamFile`, `createDamFolder` and `updateDamFolder` mutations now fail if the target folder's scope doesn't match the scope of the file or folder.
