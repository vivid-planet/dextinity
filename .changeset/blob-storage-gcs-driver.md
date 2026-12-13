---
"@dextinity/cms-api": minor
---

Add `gcs` driver for Google Cloud Storage to the blob storage

The driver authenticates with Application Default Credentials and stores the files in a single bucket, with folders as object name prefixes.
Use it instead of the `s3` driver with the S3-compatible API of Cloud Storage, which imgproxy can't read from.
Configure imgproxy with `IMGPROXY_USE_GCS=true`.

If your project types its driver as `BlobStorageConfig["backend"]["driver"]` and passes the options of all drivers, add a `gcs` entry with the `bucket` to the backend config.

**Example**

```ts
BlobStorageModule.register({
    backend: {
        driver: "gcs",
        gcs: { bucket: "my-bucket" },
    },
    cacheDirectory: "cache",
}),
```
