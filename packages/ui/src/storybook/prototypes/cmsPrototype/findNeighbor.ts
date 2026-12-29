/** The item an arrow key goes to: the next one in reading direction, or the closest one in the row above or below. */
export function findNeighbor(buttons: HTMLElement[], current: HTMLElement, key: string) {
    const index = buttons.indexOf(current);
    if (key === "ArrowLeft" || key === "ArrowRight") {
        return buttons[index + (key === "ArrowRight" ? 1 : -1)];
    }
    const from = current.getBoundingClientRect();
    const rows = buttons
        .map((button) => ({ button, box: button.getBoundingClientRect() }))
        .filter(({ box }) => (key === "ArrowDown" ? box.top >= from.bottom : box.bottom <= from.top))
        .map(({ button, box }) => ({ button, rowDistance: Math.abs(box.top - from.top), distance: Math.abs(box.left - from.left) }))
        .sort((first, second) => first.rowDistance - second.rowDistance || first.distance - second.distance);
    return rows[0]?.button;
}
