---
"@dextinity/cli": minor
---

Add `--allow-null-and-undefined` option to `generate-block-types`

The option generates nullable block fields as `field?: T | null` instead of `field: T | null`.
Use it for a package shared between sites on Dextinity 10 and 11: Dextinity 10 omits an optional block field without a value, Dextinity 11 sends `null`.

```sh
dextinity generate-block-types --allow-null-and-undefined
```
