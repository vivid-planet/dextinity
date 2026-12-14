---
"@dextinity/cms-admin": patch
---

Fix the license column of the DAM file grid

- Show the "License not valid yet" tag for files whose license starts in the future instead of "Valid until: <date>"
- Render the license validity tags as `span` elements to prevent the "In HTML, <div> cannot be a descendant of <p>" error
