---
"@dextinity/cms-api": patch
---

Stop showing the `fileLicenseExpired` warning on the last day of a file's license

The warning appeared one day before the license actually expires: a license is valid until the end of its `durationTo` day, as `isLicenseValid` already treats it. On its last day, the file now gets the `fileLicenseSoonToExpire` warning instead.
