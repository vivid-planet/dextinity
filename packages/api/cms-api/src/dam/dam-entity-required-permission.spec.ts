import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";

import { REQUIRED_PERMISSION_METADATA_KEY, type RequiredPermissionMetadata } from "../user-permissions/decorators/required-permission.decorator.js";
import { createDamMediaAlternativeResolver } from "./files/dam-media-alternatives/dam-media-alternative.resolver.js";
import { DamMediaAlternative } from "./files/dam-media-alternatives/entities/dam-media-alternative.entity.js";
import type { FileInterface } from "./files/entities/file.entity.js";
import { createDamSettingsResolver } from "./settings/dam-settings.resolver.js";
import { DamSettings } from "./settings/entities/dam-settings.entity.js";
import type { DamScopeInterface } from "./types.js";

class File {}
class Scope {}

function getRequiredPermission(entity: object): RequiredPermissionMetadata | undefined {
    return new Reflector().get<RequiredPermissionMetadata>(REQUIRED_PERMISSION_METADATA_KEY, entity as never);
}

describe.each([
    { name: "DamSettings", entity: DamSettings, createResolver: createDamSettingsResolver },
    { name: "DamMediaAlternative", entity: DamMediaAlternative, createResolver: createDamMediaAlternativeResolver },
])("required permission of $name", ({ entity, createResolver }) => {
    // Without a scope, the action log stores no scope for the entity, so a scope check would hide its entries.
    it("skips the scope check when the DAM has no scope", () => {
        createResolver({ File: File as never as new () => FileInterface });

        expect(getRequiredPermission(entity)).toEqual({ requiredPermission: ["dam"], options: { skipScopeCheck: true } });
    });

    it("checks the scope when the DAM has a scope", () => {
        createResolver({ File: File as never as new () => FileInterface, Scope: Scope as never as new () => DamScopeInterface });

        expect(getRequiredPermission(entity)).toEqual({ requiredPermission: ["dam"], options: { skipScopeCheck: false } });
    });
});
