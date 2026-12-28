import type { GridState } from "./tasks";
import { tasks } from "./tasks";

// The task is in the name of the frame, so that every task starts with a fresh list
export const task = tasks.find((candidate) => candidate.id === window.name);

function post(message: object) {
    window.parent.postMessage({ source: "news-user-test", taskId: task?.id, ...message }, "*");
}

export function reportState(state: GridState) {
    post({ type: "state", solved: task?.solved(state) ?? false });
}

function readText(element: Element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const texts: string[] = [];
    while (walker.nextNode()) {
        if (walker.currentNode.parentElement?.closest("kbd, [hidden]") == null) {
            texts.push((walker.currentNode.textContent ?? "").trim());
        }
    }
    return texts.filter((text) => text !== "").join(" ");
}

export function trackClicks() {
    document.addEventListener(
        "click",
        (event) => {
            // The clicks a keyboard triggers have no position
            const target = (event.target as Element).closest("button, a, [role=option], [role^=menuitem], input, th, tr") ?? (event.target as Element);
            const label = (target.getAttribute("aria-label") ?? readText(target)).slice(0, 60);
            post({ type: "click", label: label || target.tagName.toLowerCase() });
        },
        true,
    );
    post({ type: "ready" });
}
