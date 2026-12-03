import { cleanup, render } from "@testing-library/react";
import { type Ref, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMergedRef } from "../useMergedRef";

afterEach(cleanup);

function Slot({ slotRef }: { slotRef: Ref<HTMLDivElement> }) {
    const ownRef = useRef<HTMLDivElement>(null);
    return <div ref={useMergedRef(ownRef, slotRef)} />;
}

describe("useMergedRef", () => {
    it("calls the cleanup that the slot ref returns once on unmount", () => {
        const slotCleanup = vi.fn();
        const { unmount } = render(<Slot slotRef={() => slotCleanup} />);

        unmount();

        expect(slotCleanup).toHaveBeenCalledOnce();
    });
});
