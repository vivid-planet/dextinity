---
"@dextinity/cms-api": major
---

Type `RedirectsLinkBlock` with the `internal` and `external` targets only

Before, the type allowed any custom target, so the block data of the `internal` and `external` targets wasn't type-checked. Pass your custom targets as a type parameter, e.g. `RedirectsLinkBlock<{ news: typeof NewsLinkBlock }>`.
