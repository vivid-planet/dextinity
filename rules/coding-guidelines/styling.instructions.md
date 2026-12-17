---
description: Theme usage, SCSS modules, MUI styled in the Admin, responsive, SVG handling
applyTo: "**/*.tsx,**/*.sc.ts,**/*.css,**/*.scss"
paths:
    - "**/*.tsx"
    - "**/*.sc.ts"
    - "**/*.{css,scss}"
globs:
    - "**/*.tsx"
    - "**/*.sc.ts"
    - "**/*.{css,scss}"
alwaysApply: false
---

# Styling / CSS Rules

## Theme

- Styling decisions go through the theme (colors, typography, buttons, spacing, breakpoints, easings).
  Do **not** hard-code values in components when the theme already defines them.
- In the site, define the theme as CSS custom properties in a global stylesheet.
  Define breakpoints as SCSS variables, because media queries can't use CSS custom properties.
- Colors: use basic tokens (`primary`, `grey`, …) when the use is generic; define context-specific tokens (`colorUiLabel`, `colorUiLabelHover`) only when a name has real semantic meaning.
  Don't invent context tokens that are used once.
- Buttons / form elements: define granular tokens (`--button-primary-bg`, `--button-primary-bg-hover`, `--button-primary-border`, …) so the theme is reusable across apps.
- Typography: in the site, define one class per variant in the SCSS module of a `Typography` component, including media-query overrides and a modifier that removes the bottom margin.
  In the Admin, typography variants come from the MUI theme (`createTypographyOptions` of `@dextinity/admin`).
- Spacing: split into **dynamic** (responsive scale keyed by breakpoint) and **static** (single value) tokens.

## Where styles live

- **Static styles don't go into inline `style={{ … }}`.**
  In the site, put them in a SCSS module (`Component.module.scss`) next to the component.
  In the Admin, which builds on MUI, use the MUI theme and `styled` from MUI.
  Name classes and styled components after their semantic role (`deleteButton` / `DeleteButton`, not `styledIconButton` / `StyledIconButton`).
- Inline `style` is fine for passing a runtime value (from props or state) to the stylesheet as a CSS custom property, e.g. `style={{ "--aspect-ratio": aspectRatio }}`.
  Keep the actual styling in the stylesheet and only set the variable inline.
- Inline `style` is fine in Storybook stories and tests (e.g. story decorators, demo wrappers): the inline-style rule targets production code, so don't flag or rewrite inline styles there.
- Keep list-level layout (flex/grid/wrap) on the list container, not on item blocks.
  When the item needs sizing, wrap it in an `Item` inside the list rather than styling the block itself.
- When an Admin component gets complex, extract its styled components to a `*.sc.ts` sibling file (and GraphQL to `*.gql.ts`).

## CSS layout

- Use CSS Grid and Flexbox for alignment — but only when layout actually requires them.
  Do not blanket `display: flex` every `div`.

## Browser support

- See [browser-support.instructions.md](browser-support.instructions.md).

## Accessibility

- See [accessibility.instructions.md](accessibility.instructions.md).

## Responsive

- Mobile-first.
  Write the mobile layout first, then add breakpoint overrides upward.

## SVGs

- Prefer `<svg><use href="/icon.svg#id" /></svg>` — keeps SVGs out of the JS bundle and still allows `currentColor` theming.
- Do **not** import SVGs as React components (`import Icon from "./icon.svg"` → `<Icon />`) for production icons — they inflate the bundle.
- Do **not** use `<img src="icon.svg">` when the icon needs to be styled (e.g. color changes), since `<img>` cannot be manipulated.
