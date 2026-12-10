---
"@dextinity/cms-api": minor
---

Add `MailImagesService.renderPreviewWithImages` to preview a mail with its images in a browser

A browser can't load the `cid:` attachments that `renderWithImages` creates. `renderPreviewWithImages` renders the images as `data:` URIs instead. Since the content of a preview comes from the client, a DAM image is only shown when `isDamFileAllowed` allows its file; with it, preview URLs of the DAM (`/dam/images/preview/…`) are supported.

```tsx
const { html } = await this.mailImagesService.renderPreviewWithImages({
    render: ({ rewriteImageSrc }) =>
        renderMailHtml(
            <MjmlMailRoot config={{ pixelImageBlock, rewriteImageSrc }}>
                <MailContent />
            </MjmlMailRoot>,
        ),
    isDamFileAllowed: (file) => file.scope === undefined || this.accessControlService.isAllowed(user, "dam", file.scope),
});
```
