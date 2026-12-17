---
"@dextinity/mail-react": patch
---

Support Storybook 11 in the Storybook addon

The "Use public image URLs" toggle used `IconButton` and `WithTooltip`, which Storybook 11 removed, so a Storybook 11 build with the addon failed. The addon still supports Storybook 10.
