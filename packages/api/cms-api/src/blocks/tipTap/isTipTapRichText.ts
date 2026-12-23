import { type Extensions, getSchema } from "@tiptap/core";
import { type ClassConstructor, plainToInstance } from "class-transformer";
import { validate, type ValidationOptions } from "class-validator";

import {
    buildExtensions,
    type CreateTipTapRichTextBlockOptions,
    describeValidationErrors,
    IsTipTapContent,
    resolveTipTapOptions,
    type TipTapResolvedOptions,
} from "./createTipTapRichTextBlock.js";
import { buildEmptyTipTapDoc } from "./migrations/convertDraftJsToTipTap.js";

export type { JSONContent as TipTapRichTextContent } from "@tiptap/core";

export interface IsTipTapRichTextOptions extends Omit<
    CreateTipTapRichTextBlockOptions,
    "link" | "childBlocks" | "indexSearchText" | "migrateFromDraftJs" | "nonBreakingSpace" | "softHyphen"
> {
    /**
     * Allows non-breaking spaces. Defaults to `false`, like the Admin's `TipTapRichTextEditor`.
     */
    nonBreakingSpace?: boolean;
    /**
     * Allows soft hyphens. Defaults to `false`, like the Admin's `TipTapRichTextEditor`.
     */
    softHyphen?: boolean;
    /**
     * Enables links by passing the class that validates a link's data, e.g. a class with an `@IsUrl()`
     * property. Its properties must be decorated with class-validator decorators, since other
     * properties are rejected. Disabled by default.
     *
     * Must match the Admin's `link`, otherwise the API rejects content the editor produces.
     */
    link?: ClassConstructor<object>;
    /**
     * Additional TipTap extensions, e.g. for custom nodes. Must add the same nodes and marks as the
     * Admin's `extensions`, otherwise the API rejects content the editor produces. The schema only checks
     * where a node may appear, so validate the values of its attributes with the attributes' `validate`.
     */
    extensions?: Extensions;
}

export function resolveIsTipTapRichTextOptions(options: IsTipTapRichTextOptions): TipTapResolvedOptions {
    return {
        ...resolveTipTapOptions({ nonBreakingSpace: false, softHyphen: false, ...options, link: undefined }),
        link: !!options.link,
    };
}

/**
 * Validates TipTap JSON content stored outside of a block, e.g. by `TipTapRichTextEditorField` in the Admin.
 *
 * The options must match the Admin's, otherwise the API rejects content the editor produces.
 */
export function IsTipTapRichText(options: IsTipTapRichTextOptions = {}, validationOptions?: ValidationOptions) {
    const { link: LinkData, inlineStyles = [], placeholders = [], maxTextBlocks, listLevelMax, extensions = [] } = options;
    const resolvedOptions = resolveIsTipTapRichTextOptions(options);
    const schema = getSchema(
        buildExtensions({
            resolvedOptions,
            inlineStyles,
            placeholders,
            hasBlockChildBlocks: false,
            hasInlineChildBlocks: false,
            extensions,
        }),
    );

    return IsTipTapContent(
        schema,
        {
            inlineStyles,
            findLinkDataError: LinkData
                ? async (data) => {
                      const validationErrors = await validate(plainToInstance(LinkData, data), { forbidNonWhitelisted: true, whitelist: true });
                      return validationErrors.length > 0 ? `no valid link data: ${describeValidationErrors(validationErrors)}` : undefined;
                  }
                : undefined,
            maxTextBlocks,
            allowedPlaceholderNames: placeholders.length > 0 ? placeholders.map((placeholder) => placeholder.name) : undefined,
            listLevelMax,
            textBlocks: resolvedOptions.textBlocks,
            defaultTextBlock: resolvedOptions.defaultTextBlock,
            orderedList: resolvedOptions.orderedList,
            unorderedList: resolvedOptions.unorderedList,
            textAlign: resolvedOptions.textAlign,
            emptyContent: buildEmptyTipTapDoc(resolvedOptions),
        },
        { decoratorName: "isTipTapRichText", ...validationOptions },
    );
}
