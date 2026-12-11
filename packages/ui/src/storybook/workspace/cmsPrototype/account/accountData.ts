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
