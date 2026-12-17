---
"@dextinity/site-react": patch
"@dextinity/site-nextjs": patch
---

Name the play button on the preview image of `DamVideoBlock`, `YouTubeVideoBlock` and `VimeoVideoBlock` for screen readers

`playButtonAriaLabel` is now set on the `<button>` instead of on the default icon, so the button also has a name when a custom icon is passed via `previewImageIcon`. The default icon is hidden from assistive technology.
