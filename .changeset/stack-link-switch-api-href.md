---
"@dextinity/admin": patch
---

Fix the `href` of a `StackLink` that uses the `switchApi` from `useStackSwitch()`

The link pointed to the current URL instead of the target page, and the console logged "apiRef is not attached to a StackSwitch component", because the link rendered before the `StackSwitch` attached its api.
The error is now logged only when the `switchApi` isn't attached to a `StackSwitch` after mounting.
