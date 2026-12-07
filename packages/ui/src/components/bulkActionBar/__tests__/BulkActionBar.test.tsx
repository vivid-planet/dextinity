import { cleanup, fireEvent, render as renderWithoutShell, screen } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppShell } from "../../appShell/AppShell";
import { MenuItem } from "../../menu/MenuItem";
import { Theme } from "../../theme/Theme";
import { BulkActionBar } from "../BulkActionBar";

function render(ui: ReactElement) {
    return renderWithoutShell(ui, { wrapper: AppShell });
}

beforeEach(() => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function noop() {}

describe("BulkActionBar", () => {
    it("emits the root class and the open state while items are selected", () => {
        render(<BulkActionBar count={3} actions={[{ label: "Archive", onClick: noop }]} onClear={noop} />);

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(root.className).toContain("dextinityBulkActionBar");
        expect(root.hasAttribute("data-open")).toBe(true);
        expect(screen.getByText("3 selected").className).toContain("dextinityBulkActionBar__count");
    });

    it("renders outside the element it is placed in, so a panel around it can't hold it in place", () => {
        render(
            <div data-testid="panel">
                <BulkActionBar count={1} actions={[]} onClear={noop} />
            </div>,
        );

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(screen.getByTestId("panel").contains(root)).toBe(false);
    });

    it("keeps the theme of the page section it is placed in", () => {
        render(
            <Theme density="compact">
                <BulkActionBar count={1} actions={[]} onClear={noop} />
            </Theme>,
        );

        const root = screen.getByRole("toolbar", { name: "Bulk actions" });
        expect(root.closest<HTMLElement>("[data-dextinity-density]")?.dataset.dextinityDensity).toBe("compact");
    });

    it("throws without an app shell", () => {
        vi.spyOn(console, "error").mockImplementation(noop);

        expect(() => renderWithoutShell(<BulkActionBar count={1} actions={[]} onClear={noop} />)).toThrow("`BulkActionBar` needs an `AppShell`");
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
