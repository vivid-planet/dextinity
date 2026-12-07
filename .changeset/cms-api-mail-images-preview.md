---
"@dextinity/cms-api": minor
---

Add `MailImagesService.renderPreviewWithImages` to preview a mail with its images in a browser

A browser can't load the `cid:` attachments that `renderWithImages` creates. `renderPreviewWithImages` renders the images as `data:` URIs instead. Since the content of a preview comes from the client, a DAM image is only shown when its file is in a scope the given user has access to; preview URLs of the DAM (`/dam/images/preview/…`) are supported.

```tsx
const { html } = await this.mailImagesService.renderPreviewWithImages({
    render: ({ rewriteImageSrc }) =>
        renderMailHtml(
            <MjmlMailRoot config={{ pixelImageBlock, rewriteImageSrc }}>
                <MailContent />
            </MjmlMailRoot>,
        ),
    user,
});
```
