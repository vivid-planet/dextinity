---
"@dextinity/admin": patch
---

Don't run navigations of `RouterBrowserRouter` and `RouterMemoryRouter` as React transitions

While a navigation was pending as a transition, other renders still saw the previous location. A remote DataGrid using `useDataGridUrlState` then sent queries that alternated between the previous and the new sort or filter after a single click.
