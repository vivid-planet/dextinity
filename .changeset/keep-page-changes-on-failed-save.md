---
"@dextinity/cms-admin": patch
---

Keep unsaved changes in `createUsePage` when saving a page fails

After a failed save, for instance because the login session had expired, the page was treated as saved.
The save button was disabled and leaving the page showed no warning, so the changes were lost.
