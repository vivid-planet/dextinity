---
"@dextinity/cms-admin": minor
---

Show the license validity of the selected file in `FileField`

When the license feature is enabled, `FileField` shows the DAM's license tags below the name of the selected file if its license expires within 30 days, has expired, or isn't valid yet. Editors see the problem in every block where they use the file, for instance `DamImageBlock`, not only in the DAM.
