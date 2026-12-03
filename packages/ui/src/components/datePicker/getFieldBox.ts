export function getFieldBox(trigger: HTMLElement | null) {
    let element = trigger?.parentElement ?? null;
    while (element != null && getComputedStyle(element).display === "contents") {
        element = element.parentElement;
    }
    return element;
}
