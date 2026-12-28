import { deepEqual } from "fast-equals";

import { contentScopeAllValues } from "../../userPermissions/user/permissions/contentScope";
import type { ContentScope } from "../Provider";

function withUndefinedDimensionsAsNull(scope?: object): Record<string, unknown> {
    return Object.fromEntries(Object.entries(scope ?? {}).map(([dimension, value]) => [dimension, value ?? null]));
}

/**
 * A missing dimension stays different from a null one, as in the permission check. Must match `contentScopesAreEqual` in
 * `@dextinity/cms-api`.
 */
export function contentScopesAreEqual(scope1: object | undefined, scope2: object | undefined): boolean {
    return deepEqual(withUndefinedDimensionsAsNull(scope1), withUndefinedDimensionsAsNull(scope2));
}

/**
 * Content scopes are flat objects of primitive values, so their sorted entries form a stable key. Two scopes get the same
 * key exactly when `contentScopesAreEqual` considers them equal, so the key can replace pairwise comparisons.
 */
export function contentScopeKey(scope: object): string {
    return JSON.stringify(Object.entries(withUndefinedDimensionsAsNull(scope)).sort(([a], [b]) => a.localeCompare(b)));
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
