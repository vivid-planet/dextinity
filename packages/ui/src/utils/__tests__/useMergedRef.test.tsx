import { cleanup, render } from "@testing-library/react";
import { type Ref, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMergedRef } from "../useMergedRef";

afterEach(cleanup);

function Target({ consumerRef }: { consumerRef: Ref<HTMLDivElement> }) {
    const ownRef = useRef<HTMLDivElement>(null);
    return <div ref={useMergedRef(ownRef, consumerRef)} />;
}

describe("useMergedRef", () => {
    it("calls the cleanup that the consumer ref returns once on unmount", () => {
        const consumerCleanup = vi.fn();
        const { unmount } = render(<Target consumerRef={() => consumerCleanup} />);

        unmount();

        expect(consumerCleanup).toHaveBeenCalledOnce();
    });
});
