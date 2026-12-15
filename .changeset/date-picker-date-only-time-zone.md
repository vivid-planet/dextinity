---
"@dextinity/admin": patch
---

Show the saved day in `DatePicker` and `DateRangePicker` west of UTC

A date without a time, such as `2026-07-10`, was read as midnight UTC, so the pickers showed the previous day in time zones west of UTC, e.g. July 9 in New York.
