import { isDeepStrictEqual } from "node:util";

import type { ContentScope } from "./interfaces/content-scope.interface.js";

export const contentScopeWildcard = "*";

export function contentScopesAreEqual(scope1: object | undefined, scope2: object | undefined): boolean {
    // A scope can be a class instance (e.g. DamScope) or a plain object (e.g. from a GraphQL input).
    // Cloning both into plain objects makes them comparable across those two forms.
    return isDeepStrictEqual({ ...scope1 }, { ...scope2 });
}

function isDimensionGranted(dimension: string, scope: ContentScope, grantingScope: ContentScope): boolean {
    const value = (scope as Record<string, unknown>)[dimension];
    const grantingValue = (grantingScope as Record<string, unknown>)[dimension];
    return grantingValue === contentScopeWildcard || grantingValue === value || (grantingValue == null && value == null);
}

// `containingScope` may be broader than `scope` (e.g. via wildcards), but not narrower. Dimensions it constrains beyond
// `scope` are ignored. `isScopeWithin` in `@dextinity/cms-admin` must match this rule.
export function isScopeWithin(scope: ContentScope, containingScope: ContentScope): boolean {
    return Object.keys(scope).every((dimension) => isDimensionGranted(dimension, scope, containingScope));
}

// Whether `coveringScope` grants at least as much access as `scope`. Unlike isScopeWithin, `coveringScope` must not be
// narrower on any dimension it constrains beyond `scope` either, so the dimensions of both scopes are checked.
export function isScopeCoveredBy(scope: ContentScope, coveringScope: ContentScope): boolean {
    const dimensions = new Set([...Object.keys(coveringScope), ...Object.keys(scope)]);
    return [...dimensions].every((dimension) => isDimensionGranted(dimension, scope, coveringScope));
}
