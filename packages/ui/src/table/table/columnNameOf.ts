export function columnNameOf({ id, columnDef: { header, meta } }: { id: string; columnDef: { header?: unknown; meta?: unknown } }) {
    if (typeof meta === "object" && meta !== null && "label" in meta && typeof meta.label === "string") {
        return meta.label;
    }
    return typeof header === "string" ? header : id;
}
