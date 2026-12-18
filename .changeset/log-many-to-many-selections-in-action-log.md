---
"@dextinity/cms-api": minor
---

Log many-to-many selections in the action log

The snapshot of an entry holds the sorted IDs of the entities selected in each owned many-to-many relation, for instance the tags of a product. Changing only the selection logs an update of the entity as well. A relation with `hidden: true` is left out, like hidden fields.
