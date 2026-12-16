import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SplitButton } from "../SplitButton";

const actions = [
    { id: "save", label: "Save", onClick: () => {} },
    { id: "save-and-close", label: "Save and close", onClick: () => {} },
];

afterEach(cleanup);

describe("SplitButton", () => {
    it("emits the owner state as data attributes on the root, with the defaults when unset", () => {
        render(<SplitButton actions={actions} open={false} onOpenChange={() => {}} />);

        const root = screen.getByRole("group");
        expect(root).toHaveClass("dextinitySplitButton");
        expect([root.dataset.variant, root.dataset.color, root.dataset.size]).toStrictEqual(["contained", "primary", "default"]);
        expect(root).not.toHaveAttribute("data-disabled");
        expect(screen.getByRole("button", { name: "Save" })).toHaveClass("dextinitySplitButton__mainButton");
        expect(screen.getByRole("button", { name: "More actions" })).toHaveClass("dextinitySplitButton__menuTrigger");
    });

    it("shows the action of `mainActionId` on the button", () => {
        render(<SplitButton actions={actions} mainActionId="save-and-close" open={false} onOpenChange={() => {}} />);

        expect(screen.getByRole("button", { name: "Save and close" })).toBeInTheDocument();
    });

    it("renders no menu trigger with a single action", () => {
        render(<SplitButton actions={actions.slice(0, 1)} open={false} onOpenChange={() => {}} />);

        expect(screen.getAllByRole("button")).toHaveLength(1);
    });
});
