---
"@dextinity/cms-api": minor
---

Add `IsTipTapRichText` to validate TipTap rich text stored outside of a block

It validates the content of a `TipTapRichTextEditorField` from `@dextinity/admin` the same way the TipTap rich text block validates its content.
Pass the same options as in the Admin, and for links a class that validates a link's data:

```ts
class UrlLinkData {
    @IsUrl()
    url: string;
}

@InputType()
export class ManufacturerInput {
    @IsNullable()
    @IsTipTapRichText({ textBlocks: [{ name: "paragraph", tag: "p" }], link: UrlLinkData })
    @Field(() => GraphQLJSONObject, { nullable: true })
    description?: TipTapRichTextContent;
}
```
