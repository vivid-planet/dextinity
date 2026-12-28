---
title: Packages/Tools
sidebar_position: 4
---

### Dextinity Package Overview

A Dextinity application, at a minimum, consists of the following packages:

- **Admin:** The user interface for managing the data and content of your application
- **API:** Stores the data of your application and provides APIs for Admin, Site, and potentially others
- **Site:** The frontend that renders the content of your application as a website

---

## API {#apiPackage}

### @dextinity/cms-api

Used to integrate Dextinity into a NestJS application.

### @dextinity/brevo-api

Integrates the newsletter and email marketing service Brevo into the API. See [Brevo Module](../3-features-modules/9-brevo-module/index.md).

## Admin {#adminPackage}

The Admin's user interface is built using [MUI](https://mui.com/), [react-final-form](https://final-form.org/react), [react-router](https://reactrouter.com/), and the `@dextinity/admin` library, which provides commonly used components and tools for creating forms, UI, and data visualization.

### @dextinity/admin

:::note

Documentation and usage examples of the individual components and tools from `@dextinity/admin` and its accompanying packages can be found in our Storybook: [Storybook](https://cms-storybook.dextinity.com/)

:::

This is the core package that is used to build your Admin. Together with its accompanying packages `@dextinity/admin-*`, it provides components and tools for creating and managing the Admin's UI, routing, forms, and more.

Components for use in forms generally have an accompanying component, optimized for use with [react-final-form](https://final-form.org/react), indicated by the component's name being prefixed with "FinalForm".

Navigation and routing are managed by [React Router](https://reactrouter.com/) v8. Use its native APIs (`<Routes>`, `<Route element>`, `<Navigate>`, `useNavigate`, `useParams`) in your app, imported from `react-router`.

Using the `createDextinityTheme` function, you can create a theme that contains all the default styling for your admin. Custom options and styles can be added the same way as with MUI's [createTheme](https://mui.com/material-ui/customization/theming/#api) function. The resulting theme can simply be used with MUI's [ThemeProvider](https://mui.com/material-ui/customization/theming/#theme-provider).

#### @dextinity/admin-icons

Provides a set of icon components, based on MUI's [SvgIcon](https://mui.com/material-ui/icons/#svgicon) component.
A complete list of the admin-icons can be found here: [Storybook](https://cms-storybook.dextinity.com/?path=/story/docs-icons-all-icons--all-icons)

#### @dextinity/admin-rte

:::warning Deprecated

This package is deprecated and will be removed in a future major version. Use `TipTapRichTextEditor` from `@dextinity/admin` instead.
See the [migration guide](../7-migration-guide/migration-from-v10-to-v11.md#optional-replace-draftjs-with-tiptap) for how to replace it.

:::

Provides a customizable rich-text-editor component to allow advanced formatting of text.

#### @dextinity/admin-date-time

:::warning Deprecated

This package is deprecated. Its components have been replaced by date and time pickers in `@dextinity/admin`.
See the [migration guide](../7-migration-guide/migration-from-v8-to-v9.md#replacement-of-cometadmin-date-time) for the replacement for each component.

:::

Provides components for selecting date and time or a range or combination of date and time.

### @dextinity/cms-admin

Provides the Admin UI for the CMS features of `@dextinity/cms-api`, such as the page tree, blocks, and the DAM.

### @dextinity/brevo-admin

Provides the Admin UI for the [Brevo Module](../3-features-modules/9-brevo-module/index.md).

## Site {#sitePackage}

### @dextinity/site-nextjs

Used to integrate Dextinity into a Next.js application.

### @dextinity/site-react

Provides the framework-independent React components and helpers for the site, e.g., for rendering blocks. `@dextinity/site-nextjs` builds on this package and re-exports its components and helpers.

## Other packages {#otherPackages}

### @dextinity/mail-react

Provides utilities for building HTML emails with React and [MJML](https://mjml.io/). See [Building HTML emails](../3-features-modules/13-building-html-emails/index.md).

### @dextinity/cli

Provides the `dextinity` CLI, e.g., for generating block types from the API's block meta, for injecting site configs into files, and for installing agent features.

### @dextinity/agent-features

Contains the agent skills and rules for Dextinity projects. See [Installing agent features](../4-guides/5-installing-agent-features.md).

### @dextinity/eslint-config, @dextinity/eslint-plugin and @dextinity/oxlint-config

Provide the ESLint and oxlint configurations for the API, Admin, and Site of Dextinity projects. `@dextinity/eslint-plugin` contains the custom ESLint rules that `@dextinity/eslint-config` uses.
