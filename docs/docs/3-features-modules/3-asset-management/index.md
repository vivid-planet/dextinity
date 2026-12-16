---
title: Asset Management (DAM)
---

Dextinity has a built-in digital asset management interface (DAM). The DAM's purpose is the management of all files used on a website. That comprises media files (images, videos, audios), PDFs, zip-Files, and documents.

## Storage Backends

The DAM can be configured to use different storage backends. The following storage backends are supported:

- Local Filesystem
- Azure Storage
- S3 Compatible Storage
- Google Cloud Storage

### Google Cloud Storage

The `gcs` driver stores the files in a single bucket. Folders are object name prefixes (`<folder>/<file>`). The driver authenticates with [Application Default Credentials](https://cloud.google.com/docs/authentication/application-default-credentials), for instance the service account of the workload, so no secret is needed:

```ts
BlobStorageModule.register({
    backend: {
        driver: "gcs",
        gcs: { bucket: "my-bucket" },
    },
    cacheDirectory: "cache",
}),
```

All other options of `gcs` are passed to the `Storage` client of [`@google-cloud/storage`](https://www.npmjs.com/package/@google-cloud/storage).

Configure imgproxy to read the files from Cloud Storage with `IMGPROXY_USE_GCS=true`. imgproxy then reads them with its own service account, which needs read access to the bucket. Don't use the `s3` driver with the S3-compatible API of Cloud Storage: imgproxy can't read files that way, because Cloud Storage changes a header that the AWS SDK for Go signs, and every request fails with `SignatureDoesNotMatch`.

## Image Optimization

Images are optimized, cropped, and resized using [imgproxy](https://imgproxy.net/) to provide images optimized for different display sizes and to minimize data transfer. The resulting image is cached in the storage backend. The goal is to convert each image only once to reduce processing time.
