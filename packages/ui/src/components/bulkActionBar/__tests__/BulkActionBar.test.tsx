import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MenuItem } from "../../menu/MenuItem";
import { BulkActionBar } from "../BulkActionBar";

afterEach(cleanup);

function noop() {}

describe("BulkActionBar", () => {
    it("emits the root class, the part classes and the state attributes", () => {
        render(
            <BulkActionBar
                count={3}
                total={78}
                allSelected
                onSelectAll={noop}
                actions={[{ label: "Archive", onClick: noop }]}
                onClear={noop}
                slotProps={{ separator: { id: "separator" } }}
            />,
        );

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(root.className).toContain("dextinityBulkActionBar");
        expect(root.hasAttribute("data-open")).toBe(true);
        expect(root.hasAttribute("data-allselected")).toBe(true);
        expect(screen.getByText("All 78 selected").className).toContain("dextinityBulkActionBar__count");
        expect(document.getElementById("separator")?.className).toContain("dextinityBulkActionBar__separator");
        expect(screen.getByRole("button", { name: "Clear selection" }).className).toContain("dextinityBulkActionBar__selectAll");
    });

    it("marks destructive actions with their color", () => {
        render(<BulkActionBar count={1} actions={[{ label: "Delete", color: "error", onClick: noop }]} onClear={noop} />);

        expect(screen.getByRole("button", { name: "Delete" }).dataset.color).toBe("error");
    });

    it("explains a disabled action and keeps it reachable", () => {
        render(
            <BulkActionBar
                count={1}
                actions={[
                    { label: "Delete", disabled: true, disabledReason: "Select the subpages too", onClick: noop },
                    { label: "Archive", disabledReason: "Not shown while enabled", onClick: noop },
                ]}
                onClear={noop}
            />,
        );

        const deleteButton = screen.getByRole("button", { name: "Delete" });
        const description = document.getElementById(deleteButton.getAttribute("aria-describedby") ?? "");
        expect(description?.textContent).toBe("Select the subpages too");
        expect(deleteButton.getAttribute("aria-disabled")).toBe("true");
        expect(screen.getByRole("button", { name: "Archive" }).hasAttribute("aria-describedby")).toBe(false);
    });

    it("is closed and inert without a selection", () => {
        const { container } = render(<BulkActionBar count={0} actions={[]} onClear={noop} />);

        const root = container.firstElementChild as HTMLElement;
        expect(root.hasAttribute("data-open")).toBe(false);
        expect(root.hasAttribute("inert")).toBe(true);
    });

    it("opens an action's menu and keeps the selection on Escape in it", () => {
        const onOpenChange = vi.fn();
        const onClear = vi.fn();
        const { rerender } = render(
            <BulkActionBar
                count={2}
                actions={[{ label: "Move to", menu: <MenuItem label="Images" onClick={noop} />, open: false, onOpenChange }]}
                onClear={onClear}
            />,
        );

        const trigger = screen.getByRole("button", { name: "Move to" });
        expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
        fireEvent.click(trigger);
        expect(onOpenChange).toHaveBeenLastCalledWith(true);

        rerender(
            <BulkActionBar
                count={2}
                actions={[{ label: "Move to", menu: <MenuItem label="Images" onClick={noop} />, open: true, onOpenChange }]}
                onClear={onClear}
            />,
        );
        fireEvent.keyDown(screen.getByRole("menuitem", { name: "Images" }), { key: "Escape" });
        expect(onClear).not.toHaveBeenCalled();
    });

    it.each([
        { case: "without `onSelectAll`", count: 20, onSelectAll: undefined },
        { case: "while all items are in `count`", count: 78, onSelectAll: noop },
    ])("doesn't offer to select all $case", ({ count, onSelectAll }) => {
        render(<BulkActionBar count={count} total={78} onSelectAll={onSelectAll} actions={[]} onClear={noop} />);

        expect(screen.queryByRole("button", { name: "Select all 78" })).toBeNull();
    });

    it("offers to select all items outside the status that announces the count", () => {
        render(<BulkActionBar count={20} total={78} onSelectAll={noop} actions={[]} onClear={noop} />);

        expect(screen.getByRole("status")).not.toContainElement(screen.getByRole("button", { name: "Select all 78" }));
    });

    it("says that all items are selected without `total`", () => {
        render(<BulkActionBar count={20} allSelected actions={[]} onClear={noop} />);

        expect(screen.getByRole("status").textContent).toBe("All selected");
    });

    it("keeps showing that all items were selected while it fades out", () => {
        const { rerender } = render(<BulkActionBar count={20} total={78} allSelected onSelectAll={noop} actions={[]} onClear={noop} />);
        rerender(<BulkActionBar count={0} total={78} allSelected={false} onSelectAll={noop} actions={[]} onClear={noop} />);

        expect(screen.getByRole("toolbar", { hidden: true }).hasAttribute("data-open")).toBe(false);
        expect(screen.getByRole("status", { hidden: true }).textContent).toBe("All 78 selected");
    });

    it("runs the cleanup returned by a forwarded callback ref on unmount", () => {
        const refCleanup = vi.fn();
        const callbackRef = vi.fn(() => refCleanup);
        const { unmount } = render(<BulkActionBar ref={callbackRef} count={1} actions={[]} onClear={noop} />);
        expect(callbackRef).toHaveBeenCalledWith(screen.getByRole("toolbar"));

        unmount();
        expect(refCleanup).toHaveBeenCalledTimes(1);
        expect(callbackRef).not.toHaveBeenCalledWith(null);
    });

    it("sets and clears a forwarded object ref", () => {
        const objectRef = createRef<HTMLDivElement>();
        const { unmount } = render(<BulkActionBar ref={objectRef} count={1} actions={[]} onClear={noop} />);
        expect(objectRef.current).toBe(screen.getByRole("toolbar"));

        unmount();
        expect(objectRef.current).toBeNull();
    });
});
