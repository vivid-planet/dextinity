import { contentScopesAreEqual } from "../../contentScope/utils/contentScopeRules";

export function deduplicateContentScopes<Scope extends Record<string, unknown>>(scopes: Scope[]): Scope[] {
    return scopes.filter((scope, index) => scopes.findIndex((otherScope) => contentScopesAreEqual(otherScope, scope)) === index);
}
