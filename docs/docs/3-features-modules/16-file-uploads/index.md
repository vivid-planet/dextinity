---
title: File Uploads
---

The `FileUploadsModule` stores files that belong to an entity of the application, such as the price list of a product. Use the [DAM](/docs/features-modules/asset-management/) for assets that editors manage and reuse.

A file is uploaded as soon as a user selects it in a form, before the form is saved. Saving the form links the resulting `FileUpload` to the entity:

```ts
@ManyToOne(() => FileUpload, { nullable: true, ref: true })
@Field(() => FileUpload, { nullable: true })
priceList?: Ref<FileUpload> = undefined;
```

## Deleting unlinked file uploads

A file upload stays in the database and blob storage when nothing links to it, for instance, because the user never saves the form, replaces the file, or deletes the entity. The `delete-unlinked-file-uploads` [console command](../console-commands) deletes these file uploads. It isn't executed automatically. Run it regularly, for instance, as a daily [cron job](../cron-jobs):

```bash
npm run console:prod delete-unlinked-file-uploads
```

The command finds all relations to `FileUpload` (`@ManyToOne`, `@OneToOne` and `@ManyToMany`) in the MikroORM entities. It keeps file uploads that

- are linked through one of these relations,
- were uploaded within the grace period, which gives users time to save the form, or
- have an expiration date (`expiresIn`). They are deleted once they expire.

| Option                  | Description                                                                   |
| ----------------------- | ----------------------------------------------------------------------------- |
| `--grace-period <days>` | Only delete file uploads that were uploaded more than this number of days ago |
| `--dry-run`             | List the file uploads that would be deleted without deleting them             |

The grace period starts with the upload. A file upload that is older than the grace period is deleted the next time the command runs after its link is removed.

:::caution

The command deletes file uploads that are still in use if their ID is stored without a relation, for instance, in a JSON column, in an embeddable stored as JSON, in block data, or in another system. Don't use it in such projects. Execute it with `--dry-run` first to check which file uploads it would delete.

:::

Add an index to the columns of large tables that link to `FileUpload`. Otherwise, the command scans the whole table for every file upload it deletes.
