export type McpAccess = "read" | "write";

/** An AI client that works in the CMS on the user's behalf through the MCP server, with the user's rights at most. */
export interface McpConnection {
    id: string;
    client: string;
    device: string;
    access: McpAccess;
    connected: string;
    lastUsed: string;
}

export const mcpServerUrl = "https://cms.pixelwerk.example/mcp";

export const mcpAccessLabels: Record<McpAccess, { label: string; description: string }> = {
    read: { label: "Read only", description: "Finds and reads pages, news, and assets." },
    write: { label: "Read and edit drafts", description: "Also changes drafts. Publishing stays with you." },
};

export const initialMcpConnections: McpConnection[] = [
    { id: "claude-desktop", client: "Claude Desktop", device: "MacBook Pro", access: "write", connected: "3 Dec 2026", lastUsed: "2 hours ago" },
    { id: "cursor", client: "Cursor", device: "Windows PC", access: "read", connected: "18 Nov 2026", lastUsed: "5 days ago" },
];

export const openSourceLicenses = [
    { name: "React", license: "MIT" },
    { name: "Base UI", license: "MIT" },
    { name: "Apollo Client", license: "MIT" },
    { name: "Inter", license: "SIL Open Font License 1.1" },
    { name: "Draft.js", license: "MIT" },
];

export interface SignInSession {
    id: string;
    device: string;
    browser: string;
    place: string;
    lastActive: string;
    icon: "device-desktop" | "device-phone" | "device-tablet";
    isCurrent?: boolean;
}

export const initialSessions: SignInSession[] = [
    {
        id: "macbook",
        device: "MacBook Pro",
        browser: "Chrome",
        place: "Vienna, Austria",
        lastActive: "Active now",
        icon: "device-desktop",
        isCurrent: true,
    },
    { id: "iphone", device: "iPhone", browser: "Safari", place: "Vienna, Austria", lastActive: "2 hours ago", icon: "device-phone" },
    { id: "windows", device: "Windows PC", browser: "Edge", place: "Linz, Austria", lastActive: "3 days ago", icon: "device-desktop" },
    { id: "ipad", device: "iPad", browser: "Safari", place: "Salzburg, Austria", lastActive: "12 Nov 2026", icon: "device-tablet" },
];

export type NotificationChannel = "inApp" | "email";

export interface NotificationEvent {
    id: string;
    label: string;
    description: string;
    defaults: Record<NotificationChannel, boolean>;
}

export const notificationEvents: NotificationEvent[] = [
    {
        id: "review",
        label: "Review requested",
        description: "Someone asks you to check a page or an article before it goes live.",
        defaults: { inApp: true, email: true },
    },
    {
        id: "mention",
        label: "Comments and mentions",
        description: "Someone comments on your content or mentions you.",
        defaults: { inApp: true, email: false },
    },
    {
        id: "scheduled",
        label: "Scheduled content is live",
        description: "Something you scheduled was published.",
        defaults: { inApp: true, email: false },
    },
    {
        id: "broken-link",
        label: "Broken links",
        description: "A page you're responsible for links to a page that's gone.",
        defaults: { inApp: true, email: true },
    },
    {
        id: "jobs",
        label: "Imports and translations",
        description: "An import or a translation you started is done.",
        defaults: { inApp: true, email: false },
    },
    { id: "roles", label: "Your roles", description: "An administrator changed your roles or rights.", defaults: { inApp: true, email: true } },
];

export interface ActivityEntry {
    id: string;
    action: string;
    target: string;
    kind: string;
    when: string;
    pageId: string;
}

export const activityEntries: ActivityEntry[] = [
    { id: "1", action: "Edited", target: "Home", kind: "Page", when: "Today, 09:12", pageId: "page-tree/home" },
    {
        id: "2",
        action: "Published",
        target: "Spring release: faster editing in the page tree",
        kind: "News",
        when: "Today, 08:40",
        pageId: "news/article-1",
    },
    { id: "3", action: "Moved", target: "Team", kind: "Page", when: "Yesterday, 16:05", pageId: "page-tree/team" },
    { id: "4", action: "Uploaded 4 images to", target: "Office Vienna", kind: "Assets", when: "Yesterday, 11:30", pageId: "assets" },
    { id: "5", action: "Created a redirect for", target: "/products/cms", kind: "Redirect", when: "9 Dec 2026", pageId: "redirects" },
    { id: "6", action: "Changed the roles of", target: "Lukas Huber", kind: "User", when: "8 Dec 2026", pageId: "users/lukas-huber" },
];

export const viewedAsEntries = [{ id: "1", who: "Thomas Bauer", when: "2 Dec 2026, 14:05", duration: "8 minutes" }];
