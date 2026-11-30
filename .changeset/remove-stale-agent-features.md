---
"@dextinity/cli": minor
---

Remove skills and rules in `install-agent-features` that no source provides anymore

Until now, a skill or rule that was renamed or deleted upstream stayed installed: as a copy next to its replacement, or as a broken symlink.
The command now writes a `.dextinity-agent-features.json` manifest to each target directory and removes the items from it that no source installs anymore.
In directories installed before the manifest existed, it only removes broken symlinks.
