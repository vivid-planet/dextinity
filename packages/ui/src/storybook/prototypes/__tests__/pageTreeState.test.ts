import { describe, expect, it } from "vitest";

import { type SitePage, siteTree } from "../cmsPrototype/cmsData";
import type { Redirect } from "../cmsPrototype/CmsSiteContext";
import {
    changePageSettings,
    duplicatePages,
    findInTree,
    findRedirectedPaths,
    movePages,
    pastePages,
    redirectsAfterPathChanges,
    slugify,
} from "../cmsPrototype/pageTreeState";

describe("slugify", () => {
    it("keeps the trailing hyphen of a slug being typed", () => {
        expect(slugify("about-", { keepTrailingHyphen: true })).toBe("about-");
        expect(slugify("about ", { keepTrailingHyphen: true })).toBe("about-");
        expect(slugify("About ")).toBe("about");
    });
});

describe("changePageSettings", () => {
    it("keeps every path when the home page is renamed", () => {
        const { pages, pathChanges } = changePageSettings(siteTree, "home", {
            name: "Start",
            slug: "",
            linkTarget: "",
            documentType: "page",
            hiddenInMenu: false,
        });

        expect(pathChanges).toEqual([]);
        expect(findInTree(pages, "home")?.label).toBe("Start");
        expect(findInTree(pages, "commerce")?.path).toBe("/products/commerce");
    });

    it("changes the paths below a page whose slug changes", () => {
        const { pathChanges } = changePageSettings(siteTree, "products", {
            name: "Solutions",
            slug: "solutions",
            linkTarget: "",
            documentType: "page",
            hiddenInMenu: false,
        });

        expect(pathChanges).toContainEqual({ pageId: "commerce", from: "/products/commerce", to: "/solutions/commerce" });
        expect(pathChanges).toHaveLength(4);
    });

    it("saves a slug without the trailing hyphen it was typed with", () => {
        const { pages } = changePageSettings(siteTree, "products", {
            name: "Solutions",
            slug: "solutions-",
            linkTarget: "",
            documentType: "page",
            hiddenInMenu: false,
        });

        expect(findInTree(pages, "products")?.path).toBe("/solutions");
    });

    it("redirects the old address of a page that becomes a link, and the redirects to it, to the link's URL", () => {
        const { pages, pathChanges } = changePageSettings(siteTree, "contact", contactAsLink("https://support.example.com"));

        expect(pathChanges).toEqual([{ pageId: "contact", from: "/contact", to: "https://support.example.com" }]);
        expect(redirectsAfterPathChanges([earlierRedirect], pathChanges, "", { pages })).toContainEqual({
            ...earlierRedirect,
            target: "https://support.example.com",
        });
    });

    it("leads the redirects of a link page to its new URL", () => {
        const asLink = changePageSettings(siteTree, "contact", contactAsLink("https://support.example.com"));
        const redirects = redirectsAfterPathChanges([], asLink.pathChanges, "", { pages: asLink.pages });
        const newUrl = changePageSettings(asLink.pages, "contact", contactAsLink("https://help.example.com"));

        expect(redirectsAfterPathChanges(redirects, newUrl.pathChanges, "", newUrl)).toEqual([
            expect.objectContaining({ source: "/contact", target: "https://help.example.com" }),
        ]);
    });

    it("leaves the redirects of another link page with the same URL alone", () => {
        const asLink = changePageSettings(siteTree, "contact", contactAsLink("https://shop.example.com"));
        const redirects = redirectsAfterPathChanges([], asLink.pathChanges, "", { pages: asLink.pages });
        const shopAsPage = changePageSettings(asLink.pages, "shop", {
            name: "Shop",
            slug: "shop",
            linkTarget: "",
            documentType: "page",
            hiddenInMenu: false,
        });

        expect(redirectsAfterPathChanges(redirects, shopAsPage.pathChanges, "", shopAsPage)).toEqual(redirects);
    });

    it("removes the redirect from the address of a link page that becomes a page again", () => {
        const asLink = changePageSettings(siteTree, "contact", contactAsLink("https://support.example.com"));
        const redirects = redirectsAfterPathChanges([earlierRedirect], asLink.pathChanges, "", { pages: asLink.pages });
        const asPage = changePageSettings(asLink.pages, "contact", contactSettings);

        expect(findInTree(asPage.pages, "contact")?.path).toBe("/contact");
        expect(redirectsAfterPathChanges(redirects, asPage.pathChanges, "", asPage)).toEqual([earlierRedirect]);
    });

    it("creates no redirect from an address a subpage takes over, and removes the subpage's redirect when it moves back", () => {
        const products = { name: "Products", slug: "products", linkTarget: "", documentType: "page" as const, hiddenInMenu: false };
        const withSubpage = changePageSettings(siteTree, "commerce", products);
        const asLink = changePageSettings(withSubpage.pages, "products", {
            ...products,
            linkTarget: "https://shop.example.com",
            documentType: "link",
        });
        const redirects = redirectsAfterPathChanges([], asLink.pathChanges, "", asLink);

        expect(findInTree(asLink.pages, "commerce")?.path).toBe("/products");
        expect(redirects.map((redirect) => redirect.source)).not.toContain("/products");

        const asPage = changePageSettings(asLink.pages, "products", products);

        expect(findInTree(asPage.pages, "commerce")?.path).toBe("/products/products");
        expect(redirectsAfterPathChanges(redirects, asPage.pathChanges, "", asPage).map((redirect) => redirect.source)).not.toContain(
            "/products/products",
        );
    });

    it("leads the redirects to a subpage that moves back below a link page that becomes a page again to the subpage", () => {
        const products = { name: "Products", slug: "products", linkTarget: "", documentType: "page" as const, hiddenInMenu: false };
        const steps = [
            (pages: SitePage[]) => changePageSettings(pages, "commerce", products),
            (pages: SitePage[]) =>
                changePageSettings(pages, "products", { ...products, linkTarget: "https://shop.example.com", documentType: "link" }),
            (pages: SitePage[]) => changePageSettings(pages, "products", products),
        ];
        const { pages, redirects } = applySteps(steps);

        expect(findInTree(pages, "commerce")?.path).toBe("/products/products");
        expect(redirects).toContainEqual(expect.objectContaining({ source: "/products/commerce", target: "/products/products" }));
    });

    it("leads the redirects that were led to a page to its URL when it becomes a link, also after the URL changes", () => {
        const catalog = (id: string, name: string) => ({
            name,
            slug: "catalog",
            linkTarget: "",
            documentType: "page" as const,
            hiddenInMenu: false,
            id,
        });
        const asLink = (settings: ReturnType<typeof catalog>, linkTarget: string) => ({ ...settings, linkTarget, documentType: "link" as const });
        const products = catalog("products", "Products");
        const commerce = catalog("commerce", "Commerce");
        const steps = [
            (pages: SitePage[]) => changePageSettings(pages, "products", products),
            (pages: SitePage[]) => changePageSettings(pages, "commerce", commerce),
            (pages: SitePage[]) => changePageSettings(pages, "products", asLink(products, "https://one.example.com")),
            (pages: SitePage[]) => changePageSettings(pages, "commerce", asLink(commerce, "https://two.example.com")),
            (pages: SitePage[]) => changePageSettings(pages, "commerce", asLink(commerce, "https://three.example.com")),
        ];
        const { redirects } = applySteps(steps);

        expect(redirects).toContainEqual(expect.objectContaining({ source: "/products", target: "https://one.example.com" }));
        expect(redirects).toContainEqual(expect.objectContaining({ source: "/catalog", target: "https://three.example.com" }));
        expect(redirects).toContainEqual(expect.objectContaining({ source: "/products/commerce", target: "https://three.example.com" }));
    });
});

describe("findRedirectedPaths", () => {
    const manualRedirect = { id: "manual", source: "/team", target: "/about-us/team", type: "manual" as const, comment: "", created: "Today" };

    it("finds the paths a manual redirect leads away from", () => {
        expect(findRedirectedPaths([manualRedirect], ["/team", "/contact", undefined])).toEqual(["/team"]);
    });

    it("leaves out automatic redirects, which go away when a page gets their path", () => {
        expect(findRedirectedPaths([{ ...manualRedirect, type: "automatic" }], ["/team"])).toEqual([]);
    });

    it("finds the path a subpage takes over when the page above it becomes a link", () => {
        const { newPaths } = changePageSettings(siteTree, "about", {
            name: "About us",
            slug: "about-us",
            linkTarget: "https://about.example.com",
            documentType: "link",
            hiddenInMenu: false,
        });

        expect(findRedirectedPaths([manualRedirect], newPaths)).toEqual(["/team"]);
    });
});

describe("duplicatePages", () => {
    it("gives a copy a path no manual redirect leads away from", () => {
        const manualRedirect = { id: "manual", source: "/contact-copy", target: "/contact", type: "manual" as const, comment: "", created: "Today" };
        const { pages, copyIds } = duplicatePages(siteTree, ["contact"], [manualRedirect]);

        expect(findInTree(pages, copyIds[0])?.path).toBe("/contact-copy-2");
    });

    it("gives a copy a path below which no manual redirect leads away from a subpage's path", () => {
        const manualRedirect = {
            id: "manual",
            source: "/about-us-copy/team",
            target: "/team",
            type: "manual" as const,
            comment: "",
            created: "Today",
        };
        const { pages, copyIds } = duplicatePages(siteTree, ["about"], [manualRedirect]);

        expect(findInTree(pages, copyIds[0])?.path).toBe("/about-us-copy-2");
    });
});

describe("pastePages", () => {
    it("builds the paths of copies pasted below a link page from the nearest page above it with a local path", () => {
        const { pages, copyIds } = pastePages(siteTree, ["contact"], "shop");

        expect(findInTree(pages, copyIds[0])?.path).toBe("/contact-copy");
    });
});

describe("redirectsAfterPathChanges", () => {
    it("removes the automatic redirects from a path a new page has", () => {
        const automaticRedirect = {
            id: "automatic",
            source: "/contact",
            target: "/services/contact",
            type: "automatic" as const,
            comment: "",
            created: "Today",
        };

        expect(redirectsAfterPathChanges([automaticRedirect], [], "", { pages: siteTree })).toEqual([]);
    });
});

function applySteps(steps: Array<(pages: SitePage[]) => ReturnType<typeof changePageSettings>>) {
    return steps.reduce<{ pages: SitePage[]; redirects: Redirect[] }>(
        ({ pages, redirects }, step) => {
            const change = step(pages);
            return { pages: change.pages, redirects: redirectsAfterPathChanges(redirects, change.pathChanges, "", change) };
        },
        { pages: siteTree, redirects: [] },
    );
}

const contactSettings = {
    name: "Contact",
    slug: "contact",
    linkTarget: "",
    documentType: "page" as const,
    hiddenInMenu: false,
};

function contactAsLink(linkTarget: string) {
    return { ...contactSettings, linkTarget, documentType: "link" as const };
}

const earlierRedirect = {
    id: "earlier",
    source: "/get-in-touch",
    target: "/contact",
    type: "automatic" as const,
    comment: "",
    created: "Today",
    pageId: "contact",
};

describe("movePages", () => {
    it("moves a page to the end of the top level without a target, with its new path", () => {
        const pages: SitePage[] = [
            { id: "about", label: "About", path: "/about", children: [{ id: "team", label: "Team", path: "/about/team" }] },
            { id: "legal", label: "Legal", path: "/legal" },
        ];
        const result = movePages(pages, ["team"], null, "inside");
        expect(result.pages.map((page) => page.path)).toEqual(["/about", "/legal", "/team"]);
        expect(result.parent).toBeUndefined();
        expect(result.pathChanges).toEqual([{ pageId: "team", from: "/about/team", to: "/team" }]);
    });
});
