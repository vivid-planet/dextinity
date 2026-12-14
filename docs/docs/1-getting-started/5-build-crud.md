---
title: Build CRUD for an entity
sidebar_position: 5
---

To add an entity with a GraphQL API and admin views for listing, creating and editing it, use the [`dextinity-crud`](../11-agent-skills/2-dextinity-crud/index.md) agent skill. It writes the MikroORM entity, the resolver and DTOs, the data grid, the form, the pages and the menu entry, following the current Dextinity conventions. The code it writes is regular code in your project, which you maintain yourself. [Install the agent skills](../4-guides/5-installing-agent-features.md) to use it.

The Demo shows the same patterns in a working application. Use it as a reference when you change generated code or write a part by hand:

| Pattern                                    | API (`demo/api/src/products/`)                                  | Admin (`demo/admin/src/products/`)                                       |
| ------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Grid with search, filters and an edit page | `manufacturer.resolver.ts`                                      | `ManufacturersPage.tsx`, `ManufacturersGrid.tsx`, `ManufacturerForm.tsx` |
| Edit page with tabs and a sub-entity grid  | `product.resolver.ts`, `product-variant.resolver.ts`            | `ProductsPage.tsx`, `ProductVariantsGrid.tsx`                            |
| Manual ordering with drag-and-drop         | `product-category.resolver.ts`, `product-categories.service.ts` | `ProductCategoriesPage.tsx`, `categories/ProductCategoriesGrid.tsx`      |
