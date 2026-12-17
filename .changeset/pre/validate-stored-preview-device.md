---
"@dextinity/cms-admin": patch
---

Fix block preview crashing with "Cannot read properties of undefined (reading 'outerFrame')" when the device stored in local storage is invalid

The preview now falls back to the responsive view instead.
