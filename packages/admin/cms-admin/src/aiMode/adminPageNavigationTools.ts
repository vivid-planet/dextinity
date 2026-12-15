import type { AdminPage } from "./adminPages";
import type { AiModeTool } from "./AiModeToolsets";

// The admin knows nothing of the page: it may register its toolsets once its data loaded, or none.
const openedPageQuietPeriodMs = 1000;

export const createAdminPageNavigationTools = ({
    pages,
    navigate,
    routeUrl,
    pathname,
}: {
    pages: AdminPage[];
    navigate: (path: string) => void;
    /** The path that is open in the admin. */
    pathname: string;
    /** The URL the paths of the pages are relative to, usually the one of the content scope, e.g. "/main/en". */
    routeUrl: string;
}): AiModeTool[] => [
    {
        name: "open_admin_page",
        description:
            "Open a page of the admin's main navigation in the current content scope, e.g. when the user asks to go to the assets or the redirects, or for something only that page offers. " +
            "Open a page only when the user asks for it, or after telling them that you open it and why. " +
            "Each page offers its own tools: once it is open, the context's 'toolsets' list them. Unsaved changes of the page that is open are not lost silently: the user is asked whether to discard them, and may stay on it.",
        inputSchema: {
            type: "object",
            properties: {
                path: {
                    type: "string",
                    description: `The path of the page, one of these, each with the page's label in the navigation:\n${pages.map(({ path, label }) => `${path}: ${label}`).join("\n")}`,
                },
            },
            required: ["path"],
        },
        // Navigating changes no data, so the chat runs it without asking.
        readOnlyHint: true,
        handler: (args, { waitForOpenedPage }) => {
            const path = String(args.path ?? "");
            const page = pages.find((candidate) => candidate.path === path);
            if (!page) {
                throw new Error(`"${path}" is no page the user can open. It must be one of: ${pages.map((candidate) => candidate.path).join(", ")}.`);
            }

            const pagePath = `${routeUrl}${page.path}`;
            if (pagePath === pathname) {
                return `"${page.label}" is open already.`;
            }

            navigate(pagePath);
            return waitForOpenedPage({
                result: `Opened "${page.label}".`,
                // Not the page's path itself, as the page may redirect to a path below it.
                isOpen: (state) => state.pathname !== pathname,
                quietPeriodMs: openedPageQuietPeriodMs,
            });
        },
    },
];
