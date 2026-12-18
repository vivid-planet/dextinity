"use client";

import { useEffect, useState } from "react";

interface UseCopyToClipboardOptions {
    /** Called after the value was copied to the clipboard. */
    onCopy?: (value: string) => void;
    /** How long `copied` stays `true` after copying, in milliseconds. */
    copiedDuration?: number;
}

/**
 * Copies a value to the clipboard and reports for a moment that it was copied, so a copy button can confirm it in place.
 */
export function useCopyToClipboard({ onCopy, copiedDuration = 1600 }: UseCopyToClipboardOptions = {}) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) {
            return;
        }
        const timeout = window.setTimeout(() => setCopied(false), copiedDuration);
        return () => window.clearTimeout(timeout);
    }, [copied, copiedDuration]);

    async function copy(value: string) {
        try {
            await navigator.clipboard.writeText(value);
        } catch {
            // Without clipboard permission, the button stays as it is rather than confirming a copy that didn't happen
            return;
        }
        setCopied(true);
        onCopy?.(value);
    }

    return { copied, copy };
}
