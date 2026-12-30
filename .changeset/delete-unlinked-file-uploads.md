---
"@dextinity/cms-api": minor
---

Add `delete-unlinked-file-uploads` console command

Files uploaded with the `FileUploadsModule` stay in the database and blob storage when no entity links to them, for instance, because a user selects a file in a form but never saves it.
The command deletes file uploads that no entity links to through a MikroORM relation and that were uploaded more than 7 days ago.
Run it regularly, for instance, as a daily cron job:

```bash
npm run console:prod delete-unlinked-file-uploads
```

Use `--grace-period <days>` to change the number of days and `--dry-run` to list the affected file uploads without deleting them.

Don't use the command if the project stores IDs of file uploads without a relation, for instance, in a JSON column or in block data. These file uploads count as unlinked and would be deleted.
