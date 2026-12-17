---
"@dextinity/agent-features": patch
---

Use camelCase enum values in the `dextinity-api-graphql` and `dextinity-admin-enum` skills

The skills generated enums with PascalCase or UPPER_CASE values, which contradicts the TypeScript coding guideline.
