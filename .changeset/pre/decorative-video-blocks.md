---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
"@dextinity/site-react": minor
---

Allow marking a video as decorative in `DamVideoBlock`, `YouTubeVideoBlock` and `VimeoVideoBlock`

Editors can mark a video without controls as decorative, for instance a background video. The site then hides the video from assistive technology with `aria-hidden="true"`. The play/pause button stays accessible.

The option is only available while "Show controls" is off, because `aria-hidden` would hide the controls from screen reader users. Showing the controls unmarks the video, and the site ignores the option for a video with controls.

A block created with `createDamVideoBlock` has the option when `controls` is enabled.
