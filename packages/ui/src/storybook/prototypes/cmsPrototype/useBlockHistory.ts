import { useState } from "react";

import type { PageBlock } from "./pageBlocks";

interface History {
    past: PageBlock[][];
    present: PageBlock[];
    future: PageBlock[][];
    /** Changes with the same key in a row, e.g. typing in one field, make one step of the history. */
    lastKey: string | null;
}

const maxSteps = 100;

export type BlocksUpdate = PageBlock[] | ((blocks: PageBlock[]) => PageBlock[]);

/**
 * The page's blocks with a history to undo and redo every change, not only the last one a toast offers.
 */
export function useBlockHistory(initial: () => PageBlock[]) {
    const [history, setHistory] = useState<History>(() => ({ past: [], present: initial(), future: [], lastKey: null }));

    function setBlocks(update: BlocksUpdate, key: string | null = null) {
        setHistory((current) => {
            const next = typeof update === "function" ? update(current.present) : update;
            if (next === current.present) {
                return current;
            }
            if (key != null && key === current.lastKey) {
                return { ...current, present: next, future: [] };
            }
            return { past: [...current.past, current.present].slice(-maxSteps), present: next, future: [], lastKey: key };
        });
    }

    function undo() {
        setHistory(({ past, present, future }) =>
            past.length === 0
                ? { past, present, future, lastKey: null }
                : { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future], lastKey: null },
        );
    }

    function redo() {
        setHistory(({ past, present, future }) =>
            future.length === 0
                ? { past, present, future, lastKey: null }
                : { past: [...past, present], present: future[0], future: future.slice(1), lastKey: null },
        );
    }

    return {
        blocks: history.present,
        setBlocks,
        undo,
        redo,
        undoCount: history.past.length,
        redoCount: history.future.length,
    };
}
