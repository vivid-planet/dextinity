---
"@dextinity/site-react": minor
"@dextinity/site-nextjs": minor
---

Announce links that open in a new window in `ExternalLinkBlock` and `DamFileDownloadLinkBlock`

When the link opens in a new window or tab, the blocks add the visually hidden text "(opens in new window)" to the link, so screen reader users know about it (WCAG 2.4.4).
Pass a translated text with the new `newWindowHint` prop:

```tsx
<ExternalLinkBlock data={data} newWindowHint={intl.formatMessage({ id: "linkBlock.newWindowHint", defaultMessage: "(opens in new window)" })}>
    {children}
</ExternalLinkBlock>
```
