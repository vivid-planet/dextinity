import type { JSONContent } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import type { ClassConstructor } from "class-transformer";

import type { Block } from "../../block.js";
import { BlockMigration } from "../../migrations/BlockMigration.js";
import type { BlockMigrationInterface } from "../../migrations/types.js";
import { isValidTipTapContentSync } from "../tipTapValidation.js";
import {
    assertDraftJsMappingsMatchOptions,
    buildEmptyTipTapDoc,
    buildStrippedTipTapDoc,
    convertDraftJsToTipTap,
    type ConvertOptions,
    type DraftJsContent,
    isDraftJsContent,
} from "./convertDraftJsToTipTap.js";

interface From {
    draftContent?: DraftJsContent;
    tipTapContent?: JSONContent;
}

interface To {
    tipTapContent: JSONContent;
}

interface BuildOptions extends ConvertOptions {
    schema: Schema;
    maxTextBlocks?: number;
    link?: Block;
}

export function buildDraftJsToTipTapMigration(options: BuildOptions): ClassConstructor<BlockMigrationInterface> {
    const { schema, maxTextBlocks, resolvedOptions, link, textBlockMap, listItemMap, inlineStyleMap, listLevelMax } = options;
    const textBlocks = resolvedOptions.textBlocks;
    const emptyDoc = buildEmptyTipTapDoc(resolvedOptions);

    assertDraftJsMappingsMatchOptions({ resolvedOptions, textBlockMap, listItemMap });

    return class DraftJsToTipTapMigration extends BlockMigration<(from: From) => To> implements BlockMigrationInterface {
        public readonly toVersion = 1;

        protected migrate(from: From): To {
            // No-op for data that does not look like DraftJS (e.g. already TipTap-shaped).
            if (!isDraftJsContent(from.draftContent)) {
                if (from.tipTapContent !== undefined) {
                    return { tipTapContent: from.tipTapContent };
                }
                return { tipTapContent: emptyDoc };
            }

            const converted = convertDraftJsToTipTap(from.draftContent, {
                resolvedOptions,
                link,
                textBlockMap,
                listItemMap,
                inlineStyleMap,
                listLevelMax,
            });
            if (
                isValidTipTapContentSync(converted, schema, {
                    maxTextBlocks,
                    listLevelMax,
                    textBlocks,
                    defaultTextBlock: resolvedOptions.defaultTextBlock,
                    orderedList: resolvedOptions.orderedList,
                    unorderedList: resolvedOptions.unorderedList,
                    textAlign: resolvedOptions.textAlign,
                })
            ) {
                return { tipTapContent: converted };
            }

            if (process.env.NODE_ENV === "development") {
                throw new Error(`DraftJS->TipTap migration produced invalid content that doesn't pass validation`);
            }

            const stripped = buildStrippedTipTapDoc(from.draftContent, resolvedOptions);
            if (
                isValidTipTapContentSync(stripped, schema, {
                    maxTextBlocks,
                    textBlocks,
                    defaultTextBlock: resolvedOptions.defaultTextBlock,
                    orderedList: resolvedOptions.orderedList,
                    unorderedList: resolvedOptions.unorderedList,
                    textAlign: resolvedOptions.textAlign,
                })
            ) {
                console.warn("DraftJS->TipTap migration failed, using stripped content");
                return { tipTapContent: stripped };
            }

            console.warn("DraftJS->TipTap migration failed, lost content!");
            return { tipTapContent: emptyDoc };
        }
    };
}
