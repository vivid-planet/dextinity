import type { BlockDataInterface } from "../../block.js";
import { setMissingNullableFieldsToNull } from "../coreMigrations.js";

interface BlockDataConstructorInterface {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    new (...args: any[]): BlockDataInterface;
}

interface BlockDataMigrationVersionOptions {
    version?: number;
    vendorVersion?: number;
    coreVersion?: number;
}

// ClassDecorator for BlockData-Class
// adds the current versions to the returned value in transformToSave
export function BlockDataMigrationVersion({ version = 0, vendorVersion = 0, coreVersion = 0 }: BlockDataMigrationVersionOptions) {
    return function BlockDataMigrationVersionClassDecorator(constructor: BlockDataConstructorInterface): void {
        if (version > 0 || vendorVersion > 0 || coreVersion > 0) {
            const originalTransformToSave = constructor.prototype.transformToSave;

            // Decorate original transformToSave
            // add version numbers before saving
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            constructor.prototype.transformToSave = function (...args: any[]) {
                const transformed = originalTransformToSave.apply(this, args);
                // Block data that skipped the input validation, e.g. built on the server, may lack optional fields. The core migrations wouldn't add them once the data has $$coreVersion.
                const result = coreVersion > 0 ? setMissingNullableFieldsToNull(transformed, constructor) : transformed;

                return {
                    ...result,
                    ...(version > 0 ? { $$version: version } : {}),
                    ...(vendorVersion > 0 ? { $$vendorVersion: vendorVersion } : {}),
                    ...(coreVersion > 0 ? { $$coreVersion: coreVersion } : {}),
                };
            };

            const originalTransformToPlain = constructor.prototype.transformToPlain;

            // Decorate original transformToPlain
            // remove version numbers
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            constructor.prototype.transformToPlain = async function (...args: any[]) {
                const result = await originalTransformToPlain.apply(this, args);

                if (typeof result === "object" && result !== null) {
                    if ("$$version" in result) {
                        delete result.$$version;
                    }
                    if ("$$vendorVersion" in result) {
                        delete result.$$vendorVersion;
                    }
                    if ("$$coreVersion" in result) {
                        delete result.$$coreVersion;
                    }
                }
                return result;
            };
        }
    };
}
