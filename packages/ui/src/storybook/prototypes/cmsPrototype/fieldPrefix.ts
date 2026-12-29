/** The fields of a block inside another one, e.g. the link of a button, whose keys start with the prefix there. */
export function pickFields(fields: Record<string, string>, prefix: string): Record<string, string> {
    return Object.fromEntries(
        Object.entries(fields)
            .filter(([key]) => key.startsWith(prefix))
            .map(([key, value]) => [key.slice(prefix.length), value]),
    );
}

export function prefixFields(fields: Record<string, string>, prefix: string): Record<string, string> {
    return Object.fromEntries(Object.entries(fields).map(([key, value]) => [`${prefix}${key}`, value]));
}
