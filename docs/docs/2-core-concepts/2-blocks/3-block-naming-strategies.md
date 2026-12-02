---
title: Block Naming Strategies
---

API &#8594 Kebab Case<br />
ADMIN &#8594 Pascal Case<br />
SITE &#8594 Pascal Case

Name blocks more like what they are rather than what they contain. This excepts basic blocks like **LinkBlock** or **HeadlineBlock**.

Naming should end with **.block** in API with Kebab Case or **Block** in Pascal Case.

## Headline Example

API:<br />
`headline.block.ts`

ADMIN:<br />
`HeadlineBlock.tsx`

SITE:<br />
`HeadlineBlock.tsx`

## FeatureList Example

API:<br />
`feature-list.block.ts`<br />
`feature-list-item.block.ts`

ADMIN:<br />
`FeatureListBlock.tsx`<br />
`FeatureListItemBlock.tsx`

SITE:<br />
`FeatureListBlock.tsx`<br />
`FeatureListItemBlock.tsx`

## Folder Structure

### API

Put the API blocks directly into the blocks folder, without a folder per block.
A block that has migrations gets a folder with its name in kebab-case next to its file. This folder contains a `migrations` folder with the migrations, numbered in their names (example: `1-add-configurable-image-settings.migration.ts`).

#### Example (Blocks Folder)

`heading-section.block.ts`<br />
`image-slider.block.ts`<br />
`image-slider-item.block.ts`<br />
`media.block.ts`<br />
`full-width-image.block.ts`<br />
`full-width-image/migrations/1-add-configurable-image-settings.migration.ts`<br />
`full-width-image-content.block.ts`

### ADMIN

No folders necessary.

#### Example (Blocks Folder)

`HeadingSectionBlock.tsx`<br />
`ImageSliderBlock.tsx`<br />
`ImageSliderItemBlock.tsx`<br />
`MediaBlock.tsx`<br />
`FullWidthImageBlock.tsx`<br />
`FullWidthImageContentBlock.tsx`

### SITE (Same as ADMIN)

No folders necessary.

#### Example (Blocks Folder)

`HeadingSectionBlock.tsx`<br />
`ImageSliderBlock.tsx`<br />
`ImageSliderItemBlock.tsx`<br />
`MediaBlock.tsx`<br />
`FullWidthImageBlock.tsx`<br />
`FullWidthImageContentBlock.tsx`<br />
