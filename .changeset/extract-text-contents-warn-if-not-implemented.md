---
"@dextinity/cms-admin": minor
---

Add the option `warnIfNotImplemented` to `extractTextContents`

A block without its own `extractTextContents` warns in development that its texts are left out. Pass `warnIfNotImplemented: false` to turn off the warning for a caller that reads the texts of a block's fields itself. The AI Mode does so when it summarizes the blocks of a page for the agent.
