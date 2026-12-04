import { describe, expect, it } from "vitest";

import type { CurrentUser } from "../user-permissions/dto/current-user.js";
import { getActionLogUserId } from "./get-action-log-user-id.js";

describe("getActionLogUserId", () => {
    it("returns the ID of a signed-in user", () => {
        expect(getActionLogUserId({ id: "user-1" } as CurrentUser)).toBe("user-1");
    });

    it("returns a system user as it is", () => {
        expect(getActionLogUserId("subscription-api")).toBe("subscription-api");
    });

    it("returns system without a stored user", () => {
        expect(getActionLogUserId(undefined)).toBe("system");
    });
});
