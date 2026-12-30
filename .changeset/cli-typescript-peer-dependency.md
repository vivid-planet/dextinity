---
"@dextinity/cli": patch
---

Add `typescript` 5 as a peer dependency

The CLI loads site configs with `ts-node`, which crashes with TypeScript 7: `Cannot read properties of undefined (reading 'fileExists')`. npm installed TypeScript 7 in projects that don't declare `typescript` next to the CLI. It now installs version 5 there, and reports a conflict if the project declares another major version.
