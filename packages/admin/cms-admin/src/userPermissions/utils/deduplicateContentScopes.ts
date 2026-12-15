import { contentScopeKey } from "../../contentScope/utils/contentScopeRules";

export function deduplicateContentScopes<Scope extends Record<string, unknown>>(scopes: Scope[]): Scope[] {
    const scopesByKey = new Map<string, Scope>();
    for (const scope of scopes) {
        const key = contentScopeKey(scope);
        if (!scopesByKey.has(key)) {
            scopesByKey.set(key, scope);
        }
    }
    return [...scopesByKey.values()];
}
