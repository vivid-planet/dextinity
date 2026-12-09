# AI Mode

The chat, the AI Mode toolsets, the tools of grids and forms, and block editing are in this folder. The AI Hub proxy (`AiHubProxyModule`) and the MCP server (`AiModeMcpModule`) are in `packages/api/cms-api/src/ai-hub` and `packages/api/cms-api/src/ai-mode-mcp`. See [the docs](../../../../../docs/docs/3-features-modules/16-ai-mode/index.md) for how a project sets them up and the design decisions behind them, and keep the docs up to date when you change them.

## Running it in Demo

Set the widget ID and its secret key in `.env.local`. The team has those of Demo's widget, and `.env` points the AI Mode to the staging AI Hub:

```env
AI_HUB_API_KEY=…
AI_HUB_WIDGET_ID=…
```

The API then serves the AI Hub proxy at `/api/ai-hub` and the MCP server at `/api/mcp`, and the admin shows the switch in the header. Restart the API and the admin after setting them, and log in as a user with the `aiMode` permission, which every user in Demo has. The chat's requests go through the API, so they and the proxy's warnings show up in its logs (`pnpm exec dev-pm logs --lines 100 demo-api`).

Demo's own tools are the page tools of the MCP server (`demo/api/src/mcp/page.tools.ts`) and of the page editor (`demo/admin/src/aiMode/pageTools.ts`).

## Testing without the AI Hub

To test the host tools without the AI Hub, e.g. in Playwright, set `AI_HUB_WIDGET_ID` to any value, so that the switch shows, and route the script of the web component to a stub of `ai-hub-chat` that keeps what it is given:

```ts
await page.route(process.env.AI_HUB_WEB_COMPONENT_SCRIPT_SRC!, (route) =>
    route.fulfill({
        contentType: "text/javascript",
        body: `
            customElements.define("ai-hub-chat", class extends HTMLElement {
                bridge = {
                    registerMcpServers: (servers) => { window.aiHubMcpServers = servers; },
                    registerHostTools: (tools) => { window.aiHubHostTools = tools; },
                    setContext: (context) => { window.aiHubContext = context; },
                };
            });
        `,
    }),
);
```

Then open a page, turn on the switch, and call a tool's handler from the page, e.g. `page.evaluate(() => window.aiHubHostTools.find((tool) => tool.name === "get_page_state").handler({}))`. `window.aiHubContext` shows what is pushed to the agent. The stub runs every call without asking for approval, which is the chat's.

## Unit tests

- `pnpm --filter @dextinity/cms-admin run test:unit` for this folder
- `pnpm --filter @dextinity/cms-api run test` for the AI Hub proxy and the MCP server
- `pnpm --filter dextinity-demo-admin run test:unit` and `pnpm --filter dextinity-demo-api run test` for Demo's page tools
