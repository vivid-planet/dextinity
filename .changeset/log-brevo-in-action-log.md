---
"@dextinity/brevo-api": minor
"@dextinity/brevo-admin": minor
---

Log changes of the Brevo config, email campaigns and target groups in the action log

The entities are logged as soon as the project registers `ActionLogsModule` of `@dextinity/cms-api`. The email campaigns and target groups pages open the action log of all their entries from the more actions menu, and the forms of the config, an email campaign and a target group open the versions of the edited entry. The forms open them in a dialog, which requires `ActionLogDialogProvider` of `@dextinity/cms-admin` in `App.tsx`.
