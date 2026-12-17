import { type Extensions, getSchema, type JSONContent } from "@tiptap/core";
import { type ClassConstructor, plainToInstance } from "class-transformer";
import { registerDecorator, validate, type ValidationOptions } from "class-validator";

import {
    buildExtensions,
    createTipTapContentValidator,
    type CreateTipTapRichTextBlockOptions,
    resolveTipTapOptions,
} from "./createTipTapRichTextBlock.js";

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
     * Admin's `extensions`, otherwise the API rejects content the editor produces.
     */
    extensions?: Extensions;
    /**
     * Validates each node of a type added by `extensions`, e.g. the data stored in its attributes.
     * The schema only checks where a node may appear, not the values of its attributes.
     */
    validateNode?: (node: JSONContent) => boolean | Promise<boolean>;
}

function collectNodesOfTypes(content: JSONContent, nodeTypes: Set<string>): JSONContent[] {
    const children = (content.content ?? []).flatMap((child) => collectNodesOfTypes(child, nodeTypes));
    return content.type !== undefined && nodeTypes.has(content.type) ? [content, ...children] : children;
}

/**
 * Validates TipTap JSON content stored outside of a block, e.g. by `TipTapRichTextEditorField` in the Admin.
 *
 * The options must match the Admin's, otherwise the API rejects content the editor produces.
 */
export function IsTipTapRichText(options: IsTipTapRichTextOptions = {}, validationOptions?: ValidationOptions) {
    const { link: LinkData, inlineStyles = [], placeholders = [], maxTextBlocks, listLevelMax, extensions = [], validateNode } = options;
    const resolvedOptions = {
        ...resolveTipTapOptions({ nonBreakingSpace: false, softHyphen: false, ...options, link: undefined }),
        link: !!LinkData,
    };
    const buildOptions = { resolvedOptions, inlineStyles, placeholders, hasBlockChildBlocks: false, hasInlineChildBlocks: false };
    const schema = getSchema(buildExtensions({ ...buildOptions, extensions }));
    const builtInNodeTypes = Object.keys(getSchema(buildExtensions(buildOptions)).nodes);
    const customNodeTypes = new Set(Object.keys(schema.nodes).filter((nodeType) => !builtInNodeTypes.includes(nodeType)));

    const isValidSchemaContent = createTipTapContentValidator(schema, {
        inlineStyles,
        isValidLinkData: LinkData
            ? async (data) => {
                  const validationErrors = await validate(plainToInstance(LinkData, data), { forbidNonWhitelisted: true, whitelist: true });
                  return validationErrors.length === 0;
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
    });

    const isValidTipTapContent = async (value: unknown) => {
        if (!(await isValidSchemaContent(value))) {
            return false;
        }
        if (validateNode) {
            for (const node of collectNodesOfTypes(value as JSONContent, customNodeTypes)) {
                if (!(await validateNode(node))) {
                    return false;
                }
            }
        }
        return true;
    };

    // eslint-disable-next-line @typescript-eslint/no-wrapper-object-types
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: "isTipTapRichText",
            target: object.constructor,
            propertyName,
            options: { message: "$property must be valid TipTap JSON content", ...validationOptions },
            validator: { validate: isValidTipTapContent },
        });
    };
}
