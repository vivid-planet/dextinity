import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InfoMenu, type InfoMenuContact, type InfoMenuRelease } from "../InfoMenu";

afterEach(cleanup);

const contacts: InfoMenuContact[] = [
    {
        label: "Your partner",
        name: "Pixelwerk GmbH",
        phone: "+43 (0)732 123 456",
        status: { label: "All systems operational", color: "warning" },
    },
];

const release: InfoMenuRelease = {
    version: "10.17.0",
    changes: [{ type: "fix", text: "No false save conflict in the footer editor." }],
};

describe("InfoMenu render contract", () => {
    it("names the trigger and emits the contract class and the placement", () => {
        render(<InfoMenu open={false} onOpenChange={vi.fn()} contacts={contacts} className="consumer-class" />);

        const trigger = screen.getByRole("button", { name: "Help" });
        expect(trigger.className).toContain("dextinityInfoMenu");
        expect(trigger.className).toContain("consumer-class");
        expect(trigger.dataset.placement).toBe("bottom-end");
    });

    it("renders nothing without help and without a release", () => {
        const { container } = render(<InfoMenu open={false} onOpenChange={vi.fn()} />);

        expect(container.childElementCount).toBe(0);
    });

    it("emits the color of a status", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} contacts={contacts} />);

        const popup = await screen.findByRole("dialog");
        expect(within(popup).getByText("All systems operational").previousElementSibling?.getAttribute("data-color")).toBe("warning");
    });

    it("emits the type of each change", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} release={release} />);

        const popup = await screen.findByRole("dialog");
        expect(within(popup).getByText("Fix").dataset.type).toBe("fix");
    });

    it("drops the trunk prefix from the phone number's link", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} contacts={contacts} />);

        const popup = await screen.findByRole("dialog");
        expect(within(popup).getByRole("link", { name: "+43 (0)732 123 456" }).getAttribute("href")).toBe("tel:+43732123456");
    });
});
