import { deepEqual } from "fast-equals";

import { contentScopeAllValues } from "../../userPermissions/user/permissions/contentScope";
import type { ContentScope } from "../Provider";

export function contentScopesAreEqual(scope1: object | undefined, scope2: object | undefined): boolean {
    return deepEqual(scope1, scope2);
}

/**
 * Checks whether `scope` is within `containingScope`: for every dimension of `scope`, `containingScope` holds the same
 * value or the wildcard (which matches any value); null and undefined are treated the same. Must match `isScopeWithin`
 * in `@dextinity/cms-api`, which performs the server-side check.
 */
export function isScopeWithin(scope: ContentScope, containingScope: ContentScope): boolean {
    return Object.entries(scope).every(([dimension, value]) => {
        const containingValue = containingScope[dimension];
        return containingValue === contentScopeAllValues || containingValue === value || (containingValue == null && value == null);
    });
}
