import { type AnyExtension, getSchema, type JSONContent } from "@tiptap/core";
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
    extensions?: IsTipTapRichTextExtension[];
}

export interface IsTipTapRichTextExtension {
    extension: AnyExtension;
    /**
     * Validates each node of the extension's type, e.g. the data stored in its attributes. The schema
     * only checks where a node may appear, not the values of its attributes. Only for node extensions.
     */
    validateNode?: (node: JSONContent) => boolean | Promise<boolean>;
}

function collectNodes(content: JSONContent): JSONContent[] {
    return [content, ...(content.content ?? []).flatMap(collectNodes)];
}

/**
 * Validates TipTap JSON content stored outside of a block, e.g. by `TipTapRichTextEditorField` in the Admin.
 *
 * The options must match the Admin's, otherwise the API rejects content the editor produces.
 */
export function IsTipTapRichText(options: IsTipTapRichTextOptions = {}, validationOptions?: ValidationOptions) {
    const { link: LinkData, inlineStyles = [], placeholders = [], maxTextBlocks, listLevelMax, extensions = [] } = options;
    const resolvedOptions = {
        ...resolveTipTapOptions({ nonBreakingSpace: false, softHyphen: false, ...options, link: undefined }),
        link: !!LinkData,
    };
    const schema = getSchema(
        buildExtensions({
            resolvedOptions,
            inlineStyles,
            placeholders,
            hasBlockChildBlocks: false,
            hasInlineChildBlocks: false,
            extensions: extensions.map(({ extension }) => extension),
        }),
    );

    const nodeValidators = new Map<string, NonNullable<IsTipTapRichTextExtension["validateNode"]>>();
    for (const { extension, validateNode } of extensions) {
        if (validateNode) {
            if (extension.type !== "node") {
                throw new Error(
                    `IsTipTapRichText: validateNode is only supported for node extensions, but "${extension.name}" is a ${extension.type}.`,
                );
            }
            nodeValidators.set(extension.name, validateNode);
        }
    }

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
        for (const node of collectNodes(value as JSONContent)) {
            const validateNode = node.type !== undefined ? nodeValidators.get(node.type) : undefined;
            if (validateNode && !(await validateNode(node))) {
                return false;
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
