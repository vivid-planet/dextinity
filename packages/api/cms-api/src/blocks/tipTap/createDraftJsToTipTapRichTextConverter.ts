import type { JSONContent } from "@tiptap/core";
import { validate } from "class-validator";

import { describeValidationErrors } from "./createTipTapRichTextBlock.js";
import { IsTipTapRichText, type IsTipTapRichTextOptions, resolveIsTipTapRichTextOptions } from "./isTipTapRichText.js";
import {
    assertDraftJsHeadingsAreUnambiguous,
    assertDraftJsMappingsMatchOptions,
    convertDraftJsToTipTap,
    type ConvertOptions,
    isDraftJsContent,
} from "./migrations/convertDraftJsToTipTap.js";

export interface DraftJsToTipTapRichTextConverterOptions
    extends IsTipTapRichTextOptions, Pick<ConvertOptions, "textBlockMap" | "listItemMap" | "inlineStyleMap"> {}

/**
 * Creates a function that converts Draft.js content stored outside of a block, e.g. by `createRteField`
 * of `@dextinity/admin-rte`, to the content of `TipTapRichTextEditorField`. Use it in a database migration.
 *
 * Pass the options of the field's `IsTipTapRichText`. Formatting they don't enable is dropped, its text is kept.
 *
 * The returned function accepts the raw Draft.js content as an object or as a JSON string. It throws if the
 * converted content isn't valid for the options.
 */
export function createDraftJsToTipTapRichTextConverter({
    textBlockMap,
    listItemMap,
    inlineStyleMap,
    ...options
}: DraftJsToTipTapRichTextConverterOptions = {}): (draftContent: unknown) => Promise<JSONContent> {
    const resolvedOptions = resolveIsTipTapRichTextOptions(options);
    assertDraftJsHeadingsAreUnambiguous({ resolvedOptions, textBlockMap });
    assertDraftJsMappingsMatchOptions({ resolvedOptions, textBlockMap, listItemMap });
    for (const [draftJsInlineStyle, inlineStyle] of Object.entries(inlineStyleMap ?? {})) {
        // The validation of the content accepts unknown inline styles.
        if (!options.inlineStyles?.some(({ name }) => name === inlineStyle)) {
            throw new Error(`inlineStyleMap maps "${draftJsInlineStyle}" to the inline style "${inlineStyle}", which is not configured`);
        }
    }

    class ConvertedContent {
        @IsTipTapRichText(options)
        content: JSONContent;
    }

    return async (draftContent) => {
        const parsedDraftContent: unknown = typeof draftContent === "string" ? JSON.parse(draftContent) : draftContent;
        if (!isDraftJsContent(parsedDraftContent)) {
            throw new Error('The content is no raw Draft.js content, which is an object with "blocks" and "entityMap"');
        }

        const converted = new ConvertedContent();
        converted.content = convertDraftJsToTipTap(parsedDraftContent, {
            resolvedOptions,
            link: options.link,
            textBlockMap,
            listItemMap,
            inlineStyleMap,
            listLevelMax: options.listLevelMax,
        });

        const validationErrors = await validate(converted);
        if (validationErrors.length > 0) {
            throw new Error(`The converted Draft.js content is invalid: ${describeValidationErrors(validationErrors)}`);
        }
        return converted.content;
    };
}
