---
"@dextinity/site-nextjs": minor
---

Read the storage options of `dextinity-upload-build-assets` from environment variables

Each storage option falls back to an environment variable, so the credentials no longer have to be passed as command-line arguments, where tools that print their arguments can write them to build logs:

| Option                | Environment variable                |
| --------------------- | ----------------------------------- |
| `--bucket`            | `BUILD_ASSETS_S3_BUCKET`            |
| `--region`            | `BUILD_ASSETS_S3_REGION`            |
| `--endpoint`          | `BUILD_ASSETS_S3_ENDPOINT`          |
| `--access-key-id`     | `BUILD_ASSETS_S3_ACCESS_KEY_ID`     |
| `--secret-access-key` | `BUILD_ASSETS_S3_SECRET_ACCESS_KEY` |
| `--account-name`      | `BUILD_ASSETS_AZURE_ACCOUNT_NAME`   |
| `--account-key`       | `BUILD_ASSETS_AZURE_ACCOUNT_KEY`    |
| `--container`         | `BUILD_ASSETS_AZURE_CONTAINER`      |

An option passed on the command line takes precedence over its environment variable.

**Example**

```bash
export BUILD_ASSETS_S3_BUCKET=<bucket> BUILD_ASSETS_S3_ACCESS_KEY_ID=<id> BUILD_ASSETS_S3_SECRET_ACCESS_KEY=<key>
npx dextinity-upload-build-assets --driver s3 --storage-key-prefix my-project
```
