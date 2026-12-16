---
"@dextinity/admin": minor
---

Clear the error of `RouteWithErrorBoundary` when navigating within the route

Previously, the error stayed after navigating to another page within the same route, for instance back to a grid after its detail page threw. Only a reload or switching to another route cleared it.

For this, `ErrorBoundary` gets a `resetKeys` prop. When any of the values changes while an error is shown, the boundary clears the error and renders its children again:

```tsx
<ErrorBoundary resetKeys={[productId]}>
    <ProductDetail id={productId} />
</ErrorBoundary>
```
