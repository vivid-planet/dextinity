import { type PropsWithChildren, useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { act, render } from "test-utils";
import { describe, expect, it, vi } from "vitest";

import { AiModeToolsetsProvider, type AiModeToolsetsStore, useAiModeToolsetsStore } from "./AiModeToolsets";
import { createTestBlocks, stageItem, textItem } from "./testBlocks";
import { useAiModePageTreeDocumentToolset } from "./useAiModePageTreeDocumentToolset";

vi.mock("../blocks/context/useBlockContext", () => ({ useBlockContext: () => ({}) }));
vi.mock("../contentScope/Provider", () => ({ useContentScope: () => ({ scope: {} }) }));

const { ContentBlock, StageBlock } = createTestBlocks();

type PageState = {
    path: string;
    document: {
        __typename: string;
        id: string;
        content: { blocks: Array<ReturnType<typeof textItem>> };
        stage: { blocks: Array<ReturnType<typeof stageItem>> };
    } | null;
};

let store: AiModeToolsetsStore;
let latestPageState: PageState | undefined;

function CaptureStore({ children }: PropsWithChildren) {
    store = useAiModeToolsetsStore();
    return <>{children}</>;
}

function EditPage() {
    const [pageState, setPageState] = useState<PageState | undefined>({
        path: "/about-us",
        document: { __typename: "Page", id: "document-id", content: { blocks: [textItem("a")] }, stage: { blocks: [stageItem("s")] } },
    });
    latestPageState = pageState;
    useAiModePageTreeDocumentToolset({
        pageTreeNodeId: "node-id",
        pageState,
        setPageState,
        hasChanges: false,
        rootBlocks: [
            { name: "content", block: ContentBlock, schemaBlockName: "PageContent" },
            { name: "stage", block: StageBlock, schemaBlockName: "Stage", summarize: (_block, state, { route }) => ({ route, state }) },
        ],
        defaultTab: "content",
    });
    return null;
}

function renderEditPage(path: string) {
    render(
        <AiModeToolsetsProvider>
            <CaptureStore>
                <MemoryRouter initialEntries={[path]}>
                    <Routes>
                        <Route path="/pages/:id/edit/*" element={<EditPage />} />
                    </Routes>
                </MemoryRouter>
            </CaptureStore>
        </AiModeToolsetsProvider>,
    );
}

const callTool = (name: string, args: Record<string, unknown> = {}) => store.getTool(name)?.handler(args, { clearTextSelection: vi.fn() });

describe("useAiModePageTreeDocumentToolset", () => {
    it("reports the open tab and block from the URL", () => {
        renderEditPage("/pages/node-id/edit/content/a/edit");

        expect(store.getToolsets()[0].context).toEqual({
            pageTreeNodeId: "node-id",
            documentType: "Page",
            documentId: "document-id",
            path: "/about-us",
            activeTab: "content",
            selectedBlockRoute: "/a/edit",
            hasChanges: false,
        });
    });

    it("reports the default tab when the URL names none", () => {
        renderEditPage("/pages/node-id/edit");

        expect(store.getToolsets()[0].context).toMatchObject({ activeTab: "content", selectedBlockRoute: undefined });
    });

    it("summarizes every root block with its route, with the summary given for a root block", () => {
        renderEditPage("/pages/node-id/edit");

        expect(callTool("get_page_state")).toMatchObject({
            document: {
                content: { blocks: [{ key: "a", type: "text", route: "content/a" }] },
                stage: { route: "stage", state: { blocks: [stageItem("s")] } },
            },
        });
    });

    it("edits the blocks of any root block in the page state, keeping the others", async () => {
        renderEditPage("/pages/node-id/edit");

        await act(async () => {
            await callTool("edit_blocks", { operations: [{ operation: "hide", route: "content/a" }] });
        });

        expect(latestPageState?.document?.content.blocks).toEqual([{ ...textItem("a"), visible: false }]);
        expect(latestPageState?.document?.stage).toEqual({ blocks: [stageItem("s")] });
    });
});
