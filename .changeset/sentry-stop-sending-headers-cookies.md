---
"@dextinity/cms-api": patch
---

Stop sending request headers, cookies and the GraphQL context to Sentry

Errors reported by `SentryModule` included the `Authorization` header, cookies and, for GraphQL requests, the whole GraphQL context.
The default integrations now include `requestDataIntegration` with headers and cookies disabled.
If you pass your own `integrations`, configure `requestDataIntegration` the same way.
