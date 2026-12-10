/**
 * Returns the computed value of a color, e.g. a system color such as `Highlight`, to compare it with a computed style.
 */
export function systemColor(color: string) {
    const probe = document.createElement("div");
    probe.style.backgroundColor = color;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return resolved;
}
