---
"@dextinity/cms-api": major
---

Read the EXIF data of uploaded images with `exifreader` instead of `exifr`

`exifr` is no longer maintained and leaves a file handle open when it fails, which crashes the API on Node 26. `image.exif` of new uploads contains the human-readable description of each tag, for instance `"DateTimeOriginal": "2026:05:01 10:20:30"` instead of an ISO date and `"ExposureTime": "1/250"` instead of `0.004`. Images uploaded before keep their EXIF data in the previous format. See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required steps.
