---
"@dextinity/eslint-config": minor
---

Future: Require `PropsWithChildren` for typing `children`

Introduce a rule in `future/react.js` and `future/nextjs.js` that reports a `children` field typed as `ReactNode`, as the React coding guidelines require `PropsWithChildren`.

```diff
- const Card = ({ children, title }: { children: ReactNode; title: string }) => …
+ const Card = ({ children, title }: PropsWithChildren<{ title: string }>) => …
```

Render props and fields named `children` with other types, such as `children: TreeNode[]`, are not reported.
