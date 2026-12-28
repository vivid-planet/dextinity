import type { GridState } from "./tasks";
import { tasks } from "./tasks";

// The task is in the name of the frame, so that every task starts with a fresh list
export const task = tasks.find((candidate) => candidate.id === window.name);

const doubleClickTime = 500;
const doubleClickDistance = 8;

let listState: GridState | undefined;
let detailArticleId: string | undefined;

function post(message: object) {
    window.parent.postMessage({ source: "news-user-test", taskId: task?.id, ...message }, "*");
}

function log(label: string) {
    post({ type: "click", label });
}

function postState() {
    post({ type: "state", solved: listState != null && (task?.solved({ ...listState, detailArticleId }) ?? false) });
}

export function reportState(state: GridState) {
    listState = state;
    postState();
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
    let rowClick: { x: number; y: number; time: number } | null = null;
    document.addEventListener(
        "click",
        (event) => {
            const { clientX: x, clientY: y, timeStamp: time } = event;
            // The first click already opens the article, so the second one hits something else and `dblclick` doesn't fire
            if (
                rowClick != null &&
                event.detail > 0 &&
                time - rowClick.time < doubleClickTime &&
                Math.hypot(x - rowClick.x, y - rowClick.y) < doubleClickDistance
            ) {
                log("[Doppelklick]");
                rowClick = null;
                return;
            }
            // The clicks a keyboard triggers have no position
            const target =
                (event.target as Element).closest("button, a, [role=option], [role^=menuitem], input, th, tr") ?? (event.target as Element);
            rowClick = target.hasAttribute("data-row-id") && event.detail > 0 ? { x, y, time } : null;
            const label = (target.getAttribute("aria-label") ?? readText(target)).slice(0, 60);
            log(label || target.tagName.toLowerCase());
        },
        true,
    );
    let onDetailPage = false;
    window.addEventListener("hashchange", () => {
        const [section, id] = window.location.hash.slice(1).split("/");
        if (section === "news" && id != null) {
            onDetailPage = true;
            detailArticleId = id;
            log("[Detailseite]");
            postState();
        } else if (onDetailPage) {
            onDetailPage = false;
            log("[Zurück zur Liste]");
        }
    });
    post({ type: "ready" });
}
