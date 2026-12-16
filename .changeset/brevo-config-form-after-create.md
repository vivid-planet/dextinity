---
"@dextinity/brevo-admin": patch
---

Update the Brevo config when saving it again after creating it

Before, the config form didn't load the created config, so saving again without reloading the page called `createBrevoConfig` a second time.
