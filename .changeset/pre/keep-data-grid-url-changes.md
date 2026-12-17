---
"@dextinity/admin": patch
---

Keep every change of `useDataGridRemote` and `useDataGridUrlState` in the URL when the grid changes several times before it renders

Each change handler wrote the URL from the location of its render, so a change that followed another one before the location updated removed the first one from the URL. The grid still showed it, but it was lost on reload and missing from a shared link. This happened, for example, when the AI Mode set a grid's filter and its page.
