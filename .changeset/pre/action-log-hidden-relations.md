---
"@dextinity/cms-api": patch
---

Leave relations with `hidden: true` out of the action log snapshot

Until now, `hidden: true` only kept the entity's own fields out of the snapshot, but the ID of a hidden many-to-one or owning one-to-one relation was still stored and readable by every user who may read the entity's action log.
