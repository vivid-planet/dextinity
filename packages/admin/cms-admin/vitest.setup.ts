import "@testing-library/jest-dom/vitest";

// jsdom implements getClientRects and getBoundingClientRect only for elements, not for ranges. ProseMirror measures
// text positions with a range, e.g. when TipTap's focus command scrolls the selection into view in an animation frame.
Range.prototype.getClientRects = function () {
    return Object.assign([], { item: () => null }) as unknown as DOMRectList;
};
Range.prototype.getBoundingClientRect = function () {
    return new DOMRect();
};
