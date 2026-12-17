---
"@dextinity/cms-api": patch
---

Log deleted DAM files and folders in the action log

Deleting a file or folder removes it through the entity manager instead of a native delete, together with the media alternatives of a file, so the action log records each deletion.
