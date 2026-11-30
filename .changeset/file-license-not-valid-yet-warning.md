---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add a `fileLicenseNotValidYet` warning for files whose license starts in the future

Using such a file breaks its license, and with `blockFilesWithInvalidLicense` the DAM doesn't deliver it. Until now, no warning showed either problem.
