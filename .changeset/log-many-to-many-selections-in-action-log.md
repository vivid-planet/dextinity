---
"@dextinity/cms-api": minor
---

Log many-to-many selections in the action log

The snapshot of an entry holds the sorted IDs of the entities selected in each owned many-to-many relation, for instance the tags of a product. Changing only the selection logs an update of the entity as well. A change on the inverse side, for instance of the products of a tag, is only logged reliably if the tags of the added and removed products are loaded before the change. A relation with `hidden: true` is left out, like hidden fields.
