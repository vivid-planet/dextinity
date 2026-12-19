---
title: Styling / CSS
sidebar_position: -5
---

Style the site with SCSS modules: put a `Component.module.scss` file next to the component and
import its classes into the component. The Admin builds on MUI, so it uses the MUI theme and
`styled` from MUI instead.

## Theme

- A theme should help developers style quickly and consistently. It should contain
  definitions/variables for: colors, buttons, forms, fonts, breakpoints, easings, typography.
- Define the theme as CSS custom properties in a global stylesheet, so that every SCSS module can
  use them. Breakpoints are the exception: media queries can't use CSS custom properties, so define
  them as SCSS variables.

### Color Naming

Besides basic color definitions (like primary, secondary, grey, etc.), there should be specific
definitions with a context in mind (e.g. “colorUiLabel” with “colorUiLabelHover”). If there is no
meaningful specific context for multiple uses, it is better to just use the basic colors.

### Buttons

Define buttons or form elements very specifically to reuse the theme structure in other
applications.

:::tip Good

```scss title="styles/theme.scss"
@mixin global-theme-default {
    --button-primary-bg: #ea5d1a;
    --button-primary-bg-hover: #f08d5e;
    --button-primary-border: none;
    --button-primary-border-hover: none;
    --button-primary-border-radius: 4px;
    --button-primary-height: 46px;
    --button-primary-font-size: 16px;
    ...
}
```

:::

### Typography

In the Admin, the typography variants come from the MUI theme (`createTypographyOptions` of
`@dextinity/admin`). In the site, define a class for each typography variant in the SCSS module of a
`Typography` component, including the media queries:

:::tip Good

```scss title="Typography.module.scss"
@use "@src/styles/variables" as *;

.root {
    margin-top: 0;

    &--headline600 {
        font-size: 30px;
        line-height: 38px;
        font-weight: 900;
        margin-bottom: 32px;

        @media (min-width: $breakpoint-md) {
            font-size: 50px;
            line-height: 58px;
            margin-bottom: 36px;
        }
    }

    &--paragraph200 {
        font-size: 16px;
        line-height: 30px;
        font-weight: 400;
        margin-bottom: 18px;
    }

    &--noBottomSpacing {
        margin-bottom: 0;
    }
    ...
}
```

:::

### Spacing

One major part for consistent look and easy styling is defined spacing. Dynamic and Static are
useful categories:

:::tip Good

```scss title="styles/global.scss"
@use "./variables" as *;

:root {
    // static
    --spacing-s100: 4px;
    --spacing-s200: 8px;
    --spacing-s300: 12px;
    ...

    // dynamic
    --spacing-d100: 20px;
    --spacing-d200: 28px;
    ...

    @media (min-width: $breakpoint-md) {
        --spacing-d100: 32px;
        --spacing-d200: 64px;
        ...
    }
}
```

:::

## CSS

For the browsers we support and the rules on modern features, see
[Browser Support](./03-browser-support.md).

### Grid and Flex

Use CSS Grid and Flexbox to align elements. But only use them when necessary — it’s not required to
set `display: flex` on every `div`.

:::tip Good

```scss
.wrapper {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    ...
}
```

:::

### List and ListItem Styling

When styling a list to columns you should take the styling to the list and not to the item-block.

:::warning Bad

```tsx title="List.tsx"
<div className={styles.list}>
    {blocks.map((block) => (
        <Button key={block.key} data={block.props} />
    ))}
</div>
```

```scss title="List.module.scss"
.list {
    display: flex;
    flex-wrap: wrap;
}
```

```scss title="Button.module.scss"
.root {
    width: 25%;
}
```

:::

:::tip Good

```tsx title="List.tsx"
<div className={styles.list}>
    {blocks.map((block) => (
        <div key={block.key} className={styles.item}>
            <Button data={block.props} />
        </div>
    ))}
</div>
```

```scss title="List.module.scss"
.list {
    display: flex;
    flex-wrap: wrap;
}

.item {
    width: 25%;
}
```

:::

### Recommendation: Empty Lines

For better code readability, it is recommended to make a empty line between css and every form of
selector:

:::warning Bad

```scss
.imageWrapper {
    display: inline-block;
    max-height: 200px;
    max-width: 200px;
    cursor: pointer;
    @media (min-width: $breakpoint-md) {
        max-width: 160px;
        max-height: 160px;
    }
    @media (min-width: $breakpoint-lg) {
        max-width: 200px;
        max-height: 200px;
    }
    &:hover {
        opacity: 0.5;
    }
}
```

:::

:::tip Good

```scss
.imageWrapper {
    display: inline-block;
    max-height: 200px;
    max-width: 200px;
    cursor: pointer;

    @media (min-width: $breakpoint-md) {
        max-width: 160px;
        max-height: 160px;
    }

    @media (min-width: $breakpoint-lg) {
        max-width: 200px;
        max-height: 200px;
    }

    &:hover {
        opacity: 0.5;
    }
}
```

:::

### Mobile First Approach

When styling a site, block or component, always start with the mobile layout.
[The Mobile First approach](https://css-tricks.com/how-to-develop-and-test-a-mobile-first-design-in-2021/)
helps us to reach the majority of users and provides them with a good-looking page.

### Inline Styles

If possible, don’t use inline styles. Put static styles into the SCSS module of the component
instead (in the Admin, use `styled` from MUI).

:::warning Bad

```tsx
<button onClick={() => handleDelete(key)} style={{ padding: "0 0 8px 8px" }}>
```

:::

:::tip Good

```tsx
<button onClick={() => handleDelete(key)} className={styles.deleteButton}>
```

```scss
.deleteButton {
    padding: 0 0 8px 8px;
}
```

:::

In the Admin, create a styled component and name it after its function:

:::tip Good

```tsx
import { IconButton } from "@mui/material";

const DeleteButton = styled(IconButton)(() => ({
    padding: "0 0 8px 8px",
}));

<DeleteButton onClick={() => handleDelete(key)} />;
```

:::

An inline style is fine for passing a runtime value (from props or state) to the stylesheet as a CSS
custom property. Keep the actual styling in the stylesheet and only set the variable inline.

:::tip Good

```tsx
<div className={styles.root} style={{ "--aspect-ratio": aspectRatio }}>
```

```scss
.root {
    aspect-ratio: var(--aspect-ratio);
}
```

:::

Inline styles are also fine in Storybook stories and tests, for instance in a story decorator or a
wrapper used for demonstration. The rule above targets production code.
