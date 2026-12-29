import { describe, expect, it } from "vitest";

import { type Site, sites } from "../cmsPrototype/users/contentScope";
import { canOnSite, type CmsUser, cmsUsers } from "../cmsPrototype/users/usersData";

const user = (id: string) => cmsUsers.find((candidate) => candidate.id === id) as CmsUser;
const site = (id: string) => sites.find((candidate) => candidate.id === id) as Site;

describe("canOnSite", () => {
    it("allows on a site only what an access that covers the site allows", () => {
        // Editor for Nordlicht, translator for one Alpina site
        const lukas = user("lukas-huber");
        expect(canOnSite(lukas, "Page.update", site("nordlicht-de-de"))).toBe(true);
        expect(canOnSite(lukas, "Page.update", site("alpina-at-en"))).toBe(false);
        expect(canOnSite(lukas, "Page.read", site("alpina-at-en"))).toBe(true);
        expect(canOnSite(lukas, "Page.read", site("alpina-at-de"))).toBe(false);
    });

    it("allows what the sites share regardless of the site", () => {
        expect(canOnSite(user("lukas-huber"), "Asset.update", site("alpina-at-en"))).toBe(true);
    });

    it("denies unknown rights", () => {
        expect(canOnSite(user("lukas-huber"), "Page.unknown", site("nordlicht-de-de"))).toBe(false);
    });
});
