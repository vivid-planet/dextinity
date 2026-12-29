---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Log changes of DAM files, folders, media alternatives and settings in the action log

The DAM entities are logged as soon as the project registers `ActionLogsModule`. `DamFile`, `DamFolder`, `DamMediaAlternative` and `DamSettings` require the `dam` permission, like their resolvers. A media alternative takes its scope from its file.

In the admin, the "More actions" menu of the DAM opens the action log of the DAM, with a tab each for files, folders and media alternatives. The file form opens the versions of the file, and the DAM settings open their versions. Pass `toolbarOptions.hideActionLogAction` to `DamTable` to hide the menu item, as the file chooser dialogs do.
