import { type RefObject, useEffect, useRef, useState } from "react";

import type { LibraryAsset } from "./assetLibrary/assetLibraryData";
import { blockTypeDragFormat } from "./BlockGallery";
import styles from "./cmsPrototype.module.scss";
import { pickFields } from "./fieldPrefix";
import { missingMedia } from "./mediaBlock";
import {
    blockTypes,
    contentBlocks,
    type InsertTarget,
    mediaItemType,
    mediaPrefix,
    type PageBlock,
    type PageBlockType,
    pageListAddress,
    pageListDefinition,
    shownBlocks,
    takesNewBlock,
} from "./pageBlocks";

/** The box of the drop mark, in pixels of the previewed page. */
interface MarkBox {
    top: number;
    left: number;
    width: number;
    /** Unset for a line between two blocks. */
    height?: number;
    scale: number;
}

/** What dropping at the pointer does: add a block at a place, or replace what a media block shows. */
export type PreviewDrop = { insert: InsertTarget; mark: MarkBox } | { replaceId: string };

interface DropList {
    target: Omit<InsertTarget, "index">;
    blocks: PageBlock[];
    element: HTMLElement;
}

/** How close to the edge of a nested block the pointer goes beside that block instead of into it, in pixels. */
const outerEdge = 8;

function findElement(root: HTMLElement, id: string) {
    return root.querySelector<HTMLElement>(`[data-preview-block="${id}"]`);
}

/** The lists that take the type, outer lists before the lists inside them. */
function findDropLists(root: HTMLElement, pageBlocks: PageBlock[], type: PageBlockType, isAsset: boolean): DropList[] {
    const nested = (blocks: PageBlock[]): DropList[] =>
        blocks.flatMap((block) => {
            const element = findElement(root, block.id);
            if (element == null) {
                return [];
            }
            return (blockTypes[block.type].lists ?? []).flatMap((list) => {
                const children = shownBlocks(block, list);
                const address = { parentId: block.id, listKey: list.key };
                // An empty gallery makes an item of the file; on a filled one, the file replaces an item's image
                const takesAsset = isAsset && children.length === 0 && mediaItemType(list) != null;
                const own =
                    !list.isFixed && (takesAsset || takesNewBlock(address, list, children, type))
                        ? [{ target: { address, list }, blocks: children, element }]
                        : [];
                return [...own, ...nested(children)];
            });
        });
    const page = { target: { address: pageListAddress, list: pageListDefinition }, blocks: pageBlocks, element: root };
    const inner = nested(pageBlocks);
    // With all content groups hidden from the live view, the page takes every type, in a new content group
    return inner.length === 0 || takesNewBlock(pageListAddress, pageListDefinition, pageBlocks, type) ? [page, ...inner] : inner;
}

function distance({ left, right, top, bottom }: DOMRect, x: number, y: number) {
    return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
}

/**
 * The place for a block of the type closest to the pointer, so every point of the page is a drop target: the innermost list under the
 * pointer that takes the type, or the closest one.
 */
function findInsertion(root: HTMLElement, pageBlocks: PageBlock[], type: PageBlockType, isAsset: boolean, x: number, y: number): PreviewDrop | null {
    const lists = findDropLists(root, pageBlocks, type, isAsset).map((list) => ({
        ...list,
        distance: distance(list.element.getBoundingClientRect(), x, y),
    }));
    if (lists.length === 0) {
        return null;
    }
    const closest = Math.min(...lists.map((list) => list.distance));
    const candidates = lists.filter((list) => list.distance === closest);
    const isAtChildEdge = ({ blocks }: DropList) =>
        blocks.some((block) => {
            const rect = findElement(root, block.id)?.getBoundingClientRect();
            return rect != null && distance(rect, x, y) === 0 && Math.min(y - rect.top, rect.bottom - y) < outerEdge;
        });
    const { target, blocks, element } = candidates.find(isAtChildEdge) ?? candidates[candidates.length - 1];

    const rects = blocks.flatMap((block, index) => {
        const rect = findElement(root, block.id)?.getBoundingClientRect();
        return rect != null ? [{ index, rect }] : [];
    });
    const previous = rects.findLast(({ rect }) => (rect.top + rect.bottom) / 2 < y);
    const next = rects.find(({ index }) => index > (previous?.index ?? -1));

    const page = root.getBoundingClientRect();
    // The preview scales the page down to fit
    const scale = root.offsetWidth > 0 ? page.width / root.offsetWidth : 1;
    const toPage = (rect: { top: number; left: number; width: number }) => ({
        top: (rect.top - page.top) / scale,
        left: (rect.left - page.left) / scale,
        width: rect.width / scale,
        scale,
    });
    // A list may show none of its blocks, e.g. a closed item of an accordion, which takes the new one at the end
    const insert = { ...target, index: previous != null ? previous.index + 1 : next != null ? 0 : blocks.length };
    if (previous == null && next == null) {
        const slot = (element.querySelector("[data-empty-list]") ?? element).getBoundingClientRect();
        return { insert, mark: { ...toPage(slot), height: slot.height / scale } };
    }
    const beside = previous?.rect ?? next?.rect ?? page;
    const top = previous != null && next != null ? (previous.rect.bottom + next.rect.top) / 2 : (previous?.rect.bottom ?? next?.rect.top ?? page.top);
    // A button is narrower than its list, so the line takes the list's widest block
    const left = Math.min(beside.left, ...rects.map(({ rect }) => rect.left));
    const right = Math.max(beside.right, ...rects.map(({ rect }) => rect.right));
    return { insert, mark: toPage({ top, left, width: right - left }) };
}

/** The block under the pointer whose image or video the dragged file replaces. The edges of a filled one stay for adding a block beside it. */
function findReplacement(root: HTMLElement, blocks: PageBlock[], x: number, y: number): PreviewDrop | null {
    for (const block of blocks) {
        const rect = findElement(root, block.id)?.getBoundingClientRect();
        if (rect == null || distance(rect, x, y) > 0) {
            continue;
        }
        for (const list of blockTypes[block.type].lists ?? []) {
            const found = findReplacement(root, shownBlocks(block, list), x, y);
            if (found != null) {
                return found;
            }
        }
        const prefix = mediaPrefix(block);
        if (prefix != null) {
            // Nothing goes beside the stage
            const edge = block.type === "stage" ? 0 : missingMedia(pickFields(block.fields, prefix)) != null ? outerEdge : rect.height / 4;
            return Math.min(y - rect.top, rect.bottom - y) >= edge ? { replaceId: block.id } : null;
        }
    }
    return null;
}

interface PreviewDropOptions {
    pageRef: RefObject<HTMLDivElement | null>;
    blocks: PageBlock[];
    dragType: PageBlockType | null;
    dragAsset: LibraryAsset | null;
    onInsert: (target: InsertTarget) => void;
    onReplaceMedia: (id: string, asset: LibraryAsset) => void;
}

/**
 * Finds where a block or file dragged from the sidebar would go. The page keeps its layout while dragging, so the places don't move
 * away under the pointer.
 */
export function usePreviewDrop({ pageRef, ...options }: PreviewDropOptions) {
    const [drop, setDrop] = useState<PreviewDrop | null>(null);
    const latest = useRef(options);
    useEffect(() => {
        latest.current = options;
    });
    const isDragging = options.dragType != null;

    useEffect(() => {
        const page = pageRef.current;
        // The site's header, footer, and the empty area below them lead to the closest place too
        const site = page?.closest<HTMLElement>(`.${styles.site}`) ?? page;
        if (!isDragging || page == null || site == null) {
            return;
        }

        function find(event: globalThis.DragEvent) {
            const { blocks, dragType, dragAsset } = latest.current;
            if (page == null || dragType == null || event.dataTransfer?.types.includes(blockTypeDragFormat) !== true) {
                return null;
            }
            const { clientX, clientY } = event;
            return (
                (dragAsset != null ? findReplacement(page, blocks, clientX, clientY) : null) ??
                findInsertion(page, contentBlocks(blocks), dragType, dragAsset != null, clientX, clientY)
            );
        }

        function onDragOver(event: globalThis.DragEvent) {
            const next = find(event);
            if (next != null) {
                event.preventDefault();
            }
            setDrop((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
        }

        function onDragLeave(event: globalThis.DragEvent) {
            if (!(event.relatedTarget instanceof Node && site?.contains(event.relatedTarget) === true)) {
                setDrop(null);
            }
        }

        function onDrop(event: globalThis.DragEvent) {
            const { dragAsset, onInsert, onReplaceMedia } = latest.current;
            const found = find(event);
            if (found == null) {
                return;
            }
            event.preventDefault();
            if ("insert" in found) {
                onInsert(found.insert);
            } else if (dragAsset != null) {
                onReplaceMedia(found.replaceId, dragAsset);
            }
        }

        site.addEventListener("dragover", onDragOver);
        site.addEventListener("dragleave", onDragLeave);
        site.addEventListener("drop", onDrop);
        return () => {
            site.removeEventListener("dragover", onDragOver);
            site.removeEventListener("dragleave", onDragLeave);
            site.removeEventListener("drop", onDrop);
            setDrop(null);
        };
    }, [isDragging, pageRef]);

    return drop;
}
