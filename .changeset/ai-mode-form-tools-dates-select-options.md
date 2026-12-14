---
"@dextinity/cms-admin": patch
---

AI Mode: Read the dates and select options of a form as the agent sets them

`get_<entity>_form_state` returns a `date` field as `YYYY-MM-DD` in the user's time zone, as the date picker shows it, rather than the date-time the form may hold, e.g. `2026-07-10T22:55:55.649Z`, which the agent read as the day before. `get_<entity>_form_options` also lists the options of `select` and `multiSelect` fields, and the state returns the label of a selected option.
