import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MenuItem } from "../../menu/MenuItem";
import { Theme } from "../../theme/Theme";
import { BulkActionBar } from "../BulkActionBar";

afterEach(cleanup);

function noop() {}

describe("BulkActionBar", () => {
    it("emits the root class and the open state while items are selected", () => {
        render(<BulkActionBar count={3} actions={[{ label: "Archive", onClick: noop }]} onClear={noop} />);

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(root.className).toContain("dextinityBulkActionBar");
        expect(root.hasAttribute("data-open")).toBe(true);
        expect(screen.getByText("3 selected").className).toContain("dextinityBulkActionBar__count");
    });

    it("renders outside the element it is placed in, within its theme", () => {
        render(
            <Theme data-testid="theme">
                <div data-testid="panel">
                    <BulkActionBar count={1} actions={[]} onClear={noop} />
                </div>
            </Theme>,
        );

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(screen.getByTestId("panel").contains(root)).toBe(false);
        expect(screen.getByTestId("theme").contains(root)).toBe(true);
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
        render(<BulkActionBar count={0} actions={[]} onClear={noop} />);

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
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
    it("sets and clears a forwarded object ref", () => {
        const objectRef = createRef<HTMLDivElement>();
        const { unmount } = render(<BulkActionBar ref={objectRef} count={1} actions={[]} onClear={noop} />);
        expect(objectRef.current).toBe(screen.getByRole("toolbar"));

        unmount();
        expect(objectRef.current).toBeNull();
    });
});
