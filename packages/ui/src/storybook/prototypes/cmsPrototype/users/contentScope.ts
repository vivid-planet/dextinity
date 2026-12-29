/** One layer of the project's content scope, e.g. brand, country, or language; a project can have any number of them. */
export interface ScopeDimension {
    key: string;
    label: string;
    /** For "all …", e.g. "countries". */
    pluralLabel: string;
    options: { value: string; label: string; shortLabel: string }[];
}

/** The layers of the content scope, from the broadest to the narrowest, as the top bar's scope switcher shows them. */
export const scopeDimensions: ScopeDimension[] = [
    {
        key: "brand",
        label: "Brand",
        pluralLabel: "brands",
        options: [
            { value: "alpina", label: "Alpina", shortLabel: "Alpina" },
            { value: "nordlicht", label: "Nordlicht", shortLabel: "Nordlicht" },
            { value: "vivo", label: "Vivo", shortLabel: "Vivo" },
        ],
    },
    {
        key: "country",
        label: "Country",
        pluralLabel: "countries",
        options: [
            { value: "at", label: "Austria", shortLabel: "AT" },
            { value: "de", label: "Germany", shortLabel: "DE" },
            { value: "ch", label: "Switzerland", shortLabel: "CH" },
        ],
    },
    {
        key: "language",
        label: "Language",
        pluralLabel: "languages",
        options: [
            { value: "de", label: "German", shortLabel: "de" },
            { value: "en", label: "English", shortLabel: "en" },
            { value: "fr", label: "French", shortLabel: "fr" },
        ],
    },
];

/** A site: one value of each layer. Not every combination of the layers is a site. */
export interface Site {
    id: string;
    values: Record<string, string>;
}

function site(brand: string, country: string, language: string): Site {
    return { id: `${brand}-${country}-${language}`, values: { brand, country, language } };
}

export const sites: Site[] = [
    site("alpina", "at", "de"),
    site("alpina", "at", "en"),
    site("alpina", "de", "de"),
    site("alpina", "ch", "de"),
    site("alpina", "ch", "fr"),
    site("nordlicht", "de", "de"),
    site("nordlicht", "de", "en"),
    site("nordlicht", "at", "de"),
    site("vivo", "at", "de"),
    site("vivo", "ch", "de"),
    site("vivo", "ch", "fr"),
    site("vivo", "ch", "en"),
];

/**
 * Where a role applies. `layers`: the chosen values of each layer, a layer missing or empty meaning all its values; sites added later that
 * match are included. `sites`: exactly these sites, for combinations the layers can't express.
 */
export type ContentScope = { kind: "layers"; values: Record<string, string[]> } | { kind: "sites"; siteIds: string[] };

export const allSites: ContentScope = { kind: "layers", values: {} };

export function layers(values: Record<string, string[]>): ContentScope {
    return { kind: "layers", values };
}

export function pickedSites(...siteIds: string[]): ContentScope {
    return { kind: "sites", siteIds };
}

export function getOptionLabel(dimension: ScopeDimension, value: string) {
    return dimension.options.find((option) => option.value === value)?.label ?? value;
}

/** The site's value of each layer, in the order of the layers, as the scope switcher takes it. */
export function getSiteValue(candidate: Site) {
    return scopeDimensions.map((dimension) => candidate.values[dimension.key]);
}

export function formatSite(candidate: Site) {
    return scopeDimensions.map((dimension) => getOptionLabel(dimension, candidate.values[dimension.key])).join(" · ");
}

function restrictedDimensions(values: Record<string, string[]>) {
    return scopeDimensions.filter((dimension) => (values[dimension.key] ?? []).length > 0);
}

function formatDimension(dimension: ScopeDimension, values: Record<string, string[]>) {
    const chosen = values[dimension.key] ?? [];
    return chosen.length === 0 ? `all ${dimension.pluralLabel}` : chosen.map((value) => getOptionLabel(dimension, value)).join(", ");
}

/** The sites a scope covers today. */
export function getScopeSites(scope: ContentScope) {
    if (scope.kind === "sites") {
        return sites.filter((candidate) => scope.siteIds.includes(candidate.id));
    }
    return sites.filter((candidate) =>
        scopeDimensions.every((dimension) => {
            const chosen = scope.values[dimension.key] ?? [];
            return chosen.length === 0 || chosen.includes(candidate.values[dimension.key]);
        }),
    );
}

export function isAllSites(scope: ContentScope) {
    return scope.kind === "layers" && restrictedDimensions(scope.values).length === 0;
}

/** E.g. "All sites", "Alpina · all countries · German", or "Alpina · Austria · English and 1 more site". */
export function formatScope(scope: ContentScope) {
    if (scope.kind === "sites") {
        const chosen = getScopeSites(scope);
        if (chosen.length === 0) {
            return "No site";
        }
        const rest = chosen.length - 1;
        return rest === 0 ? formatSite(chosen[0]) : `${formatSite(chosen[0])} and ${rest} more ${rest === 1 ? "site" : "sites"}`;
    }
    if (isAllSites(scope)) {
        return "All sites";
    }
    const text = scopeDimensions.map((dimension) => formatDimension(dimension, scope.values)).join(" · ");
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Only what restricts the scope, e.g. "Austria" or "2 sites"; empty for all sites. */
export function formatScopeShort(scope: ContentScope) {
    if (scope.kind === "sites") {
        const count = getScopeSites(scope).length;
        return count === 1 ? formatSite(getScopeSites(scope)[0]) : `${count} sites`;
    }
    return restrictedDimensions(scope.values)
        .map((dimension) => formatDimension(dimension, scope.values))
        .join(" · ");
}

/** The CASL condition on the content scope, e.g. `{ scope: { country: { $in: ["at"] } } }`; empty for all sites. */
export function formatCaslCondition(scope: ContentScope) {
    const quote = (value: string) => `"${value}"`;
    if (scope.kind === "sites") {
        const list = getScopeSites(scope).map(
            (candidate) => `{ ${scopeDimensions.map((dimension) => `${dimension.key}: ${quote(candidate.values[dimension.key])}`).join(", ")} }`,
        );
        return `{ scope: { $in: [${list.join(", ")}] } }`;
    }
    const conditions = restrictedDimensions(scope.values).map(
        (dimension) => `${dimension.key}: { $in: [${(scope.values[dimension.key] ?? []).map(quote).join(", ")}] }`,
    );
    return conditions.length === 0 ? "" : `{ scope: { ${conditions.join(", ")} } }`;
}
