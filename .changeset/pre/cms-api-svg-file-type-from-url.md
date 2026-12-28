---
"@dextinity/cms-api": major
---

Detect the file type of SVG files in `createFileUploadInputFromUrl`

`file-type` can't detect text-based formats such as SVG, which resulted in files named `<name>.undefined` without a MIME type. The file type is now taken from the extension in the URL when `file-type` can't detect it.

**Breaking:** If neither works, `createFileUploadInputFromUrl` throws an error instead of returning a file without a type.
