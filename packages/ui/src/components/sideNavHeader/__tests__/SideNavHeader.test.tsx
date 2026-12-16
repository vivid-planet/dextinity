import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SideNavContext } from "../../sideNav/sideNavContext";
import { SideNavHeader } from "../SideNavHeader";

afterEach(cleanup);

describe("SideNavHeader render contract", () => {
    it("emits its layout and the variant of the short text", () => {
        render(
            <SideNavHeader
                data-testid="header"
                logo={<img alt="Product" />}
                title="Careers"
                subtitle="Example Ltd"
                layout="inline"
                subtitleVariant="tag"
            />,
        );

        const header = screen.getByTestId("header");
        expect(header.className).toContain("dextinitySideNavHeader");
        expect([header.dataset.layout, header.dataset.subtitlevariant, header.hasAttribute("data-collapsed")]).toStrictEqual([
            "inline",
            "tag",
            false,
        ]);
        expect(screen.getByText("Careers").className).toContain("dextinitySideNavHeader__title");
        expect(screen.getByText("Example Ltd").className).toContain("dextinitySideNavHeader__subtitle");
    });

    it("names the partner after the built-in text", () => {
        render(<SideNavHeader customerLogo={<img alt="Customer" />} managedBy={<img alt="Partner" />} labels={{ managedBy: "betreut von" }} />);

        expect(screen.getByRole("img", { name: "Customer" }).closest(".dextinitySideNavHeader__customer")).not.toBeNull();
        expect(screen.getByText("betreut von").className).toContain("dextinitySideNavHeader__managedBy");
    });

    it("shows only the product's sign while the SideNav is collapsed", () => {
        render(
            <SideNavContext.Provider value={{ collapsed: true }}>
                <SideNavHeader
                    data-testid="header"
                    logo={<img alt="Logo" />}
                    logoMark={<img alt="Sign" />}
                    title="Careers"
                    customerLogo={<img alt="Customer" />}
                />
            </SideNavContext.Provider>,
        );

        expect(screen.getByTestId("header").hasAttribute("data-collapsed")).toBe(true);
        expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toStrictEqual(["Sign"]);
        expect(screen.queryByText("Careers")).toBeNull();
    });
});
