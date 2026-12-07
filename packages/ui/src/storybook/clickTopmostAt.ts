import { userEvent } from "storybook/test";

/**
 * Clicks the element that is on top at `offset` from the top-left corner of `element`, its middle by default, as a real click would.
 * `userEvent.click` dispatches on `element` itself, so it misses whatever covers it.
 */
export async function clickTopmostAt(element: Element, offset?: { x: number; y: number }) {
    const { left, top, width, height } = element.getBoundingClientRect();
    const { x, y } = offset ?? { x: width / 2, y: height / 2 };
    const topmost = element.ownerDocument.elementFromPoint(left + x, top + y);
    if (topmost == null) {
        throw new Error("Nothing is on top at that point of the element; is it scrolled out of view?");
    }
    await userEvent.click(topmost);
}
