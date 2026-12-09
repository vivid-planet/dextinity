import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InfoMenu, type InfoMenuContact, type InfoMenuRelease } from "../InfoMenu";

afterEach(cleanup);

const contacts: InfoMenuContact[] = [
    {
        label: "Your partner",
        name: "Pixelwerk GmbH",
        phone: "+43 (0)732 123 456",
        hours: "Mon–Fri, 8 am – 5 pm",
        status: { label: "All systems operational", color: "warning" },
    },
];

const release: InfoMenuRelease = {
    version: "10.17.0",
    changes: [
        { type: "fix", text: "No false save conflict in the footer editor." },
        { type: "new", text: "Crop images directly in the image block." },
        { type: "new", text: "AI assistant suggests alt texts." },
    ],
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

    it("maps the color of a status to the status of its indicator", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} contacts={contacts} />);

        const popup = await screen.findByRole("dialog");
        expect(within(popup).getByText("All systems operational").dataset.status).toBe("warning");
    });

    it("names each contact's card with a heading and lists the opening hours after the ways to reach it", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} contacts={contacts} />);

        const popup = await screen.findByRole("dialog");
        const [card] = within(popup).getAllByRole("listitem");
        expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe("Pixelwerk GmbH");
        const channels = within(card)
            .getAllByRole("listitem")
            .map((item) => item.textContent);
        expect(channels).toStrictEqual(["+43 (0)732 123 456", "Mon–Fri, 8 am – 5 pm"]);
    });

    it("groups the changes by type in the order new, improved, fixed and skips empty groups", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} release={release} />);

        const popup = await screen.findByRole("dialog");
        const groups = within(popup).getAllByRole("region");
        expect(groups.map((group) => within(group).getByRole("heading", { level: 3 }).textContent)).toStrictEqual(["New", "Fixed"]);
        expect(within(popup).getByRole("region", { name: "New" })).toBe(groups[0]);
        expect(groups[0].dataset.type).toBe("new");
        expect(
            within(groups[0])
                .getAllByRole("listitem")
                .map((item) => item.textContent),
        ).toStrictEqual(["Crop images directly in the image block.", "AI assistant suggests alt texts."]);
    });

    it("drops the trunk prefix from the phone number's link", async () => {
        render(<InfoMenu open onOpenChange={vi.fn()} contacts={contacts} />);

        const popup = await screen.findByRole("dialog");
        expect(within(popup).getByRole("link", { name: "+43 (0)732 123 456" }).getAttribute("href")).toBe("tel:+43732123456");
    });
});
