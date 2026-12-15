import { type PropsWithChildren, useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router";
import { act, render } from "test-utils";
import { describe, expect, it, vi } from "vitest";

import { AiModeToolsetsProvider, type AiModeToolsetsStore, useAiModeToolsetsStore } from "./AiModeToolsets";
import { createTestBlocks, stageItem, textItem } from "./testBlocks";
import { createTestToolHelpers } from "./testToolHelpers";
import { type AiModePageTreeDocumentTab, useAiModePageTreeDocumentToolset } from "./useAiModePageTreeDocumentToolset";

vi.mock("../blocks/context/useBlockContext", () => ({ useBlockContext: () => ({}) }));
vi.mock("../contentScope/Provider", () => ({ useContentScope: () => ({ scope: {} }) }));

const { ContentBlock, StageBlock } = createTestBlocks();

type PageState = {
    id: string;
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

const tabs: AiModePageTreeDocumentTab[] = [{ key: "content", rootBlock: "content" }, { key: "stage", rootBlock: "stage" }, { key: "dependents" }];

function EditPage({ hasTabs = true, pageTreeNodeId = "node-id" }: { hasTabs?: boolean; pageTreeNodeId?: string }) {
    const [pageState, setPageState] = useState<PageState | undefined>({
        id: "node-id",
        path: "/about-us",
        document: { __typename: "Page", id: "document-id", content: { blocks: [textItem("a")] }, stage: { blocks: [stageItem("s")] } },
    });
    latestPageState = pageState;
    useAiModePageTreeDocumentToolset({
        pageTreeNodeId,
        pageState,
        setPageState,
        hasChanges: false,
        rootBlocks: hasTabs
            ? [
                  { name: "content", block: ContentBlock, schemaBlockName: "PageContent" },
                  { name: "stage", block: StageBlock, schemaBlockName: "Stage" },
              ]
            : [{ name: "content", block: ContentBlock, schemaBlockName: "PageContent" }],
        tabs: hasTabs ? tabs : undefined,
    });
    return null;
}

function renderEditPage(path: string, { hasTabs, pageTreeNodeId }: { hasTabs?: boolean; pageTreeNodeId?: string } = {}) {
    render(
        <AiModeToolsetsProvider>
            <CaptureStore>
                <MemoryRouter initialEntries={[path]}>
                    <Routes>
                        <Route path="/pages/:id/edit/*" element={<EditPage hasTabs={hasTabs} pageTreeNodeId={pageTreeNodeId} />} />
                    </Routes>
                </MemoryRouter>
            </CaptureStore>
        </AiModeToolsetsProvider>,
    );
}

const callTool = (name: string, args: Record<string, unknown> = {}) => store.getTool(name)?.handler(args, createTestToolHelpers());

describe("useAiModePageTreeDocumentToolset", () => {
    it("reports the open block of the first tab, whose URL is the editor's own", () => {
        renderEditPage("/pages/node-id/edit/a/blocks");

        expect(store.getToolsets()[0].context).toEqual({
            pageTreeNodeId: "node-id",
            documentType: "Page",
            documentId: "document-id",
            path: "/about-us",
            activeRootBlock: "content",
            selectedBlockRoute: "/a/blocks",
            hasChanges: false,
        });
    });

    // The editor stays mounted when it opens another node, so that open_page_tree_node doesn't return with the previous document.
    it("registers nothing while the state of the previous node is still loaded", () => {
        renderEditPage("/pages/other-node-id/edit", { pageTreeNodeId: "other-node-id" });

        expect(store.getToolsets()).toEqual([]);
    });

    it("reports the root block of the first tab when nothing is open", () => {
        renderEditPage("/pages/node-id/edit");

        expect(store.getToolsets()[0].context).toMatchObject({ activeRootBlock: "content", selectedBlockRoute: undefined });
    });

    it("reports the open block of a later tab below the tab's key", () => {
        renderEditPage("/pages/node-id/edit/stage/s/edit");

        expect(store.getToolsets()[0].context).toMatchObject({ activeRootBlock: "stage", selectedBlockRoute: "/s/edit" });
    });

    it("reports no root block for a tab without one", () => {
        renderEditPage("/pages/node-id/edit/dependents");

        expect(store.getToolsets()[0].context).toMatchObject({ activeRootBlock: undefined, selectedBlockRoute: undefined });
    });

    it("reports the only root block of an editor without tabs", () => {
        renderEditPage("/pages/node-id/edit/a/blocks", { hasTabs: false });

        expect(store.getToolsets()[0].context).toMatchObject({ activeRootBlock: "content", selectedBlockRoute: "/a/blocks" });
    });

    it("summarizes every root block with its route", () => {
        renderEditPage("/pages/node-id/edit");

        expect(callTool("get_page_state")).toMatchObject({
            document: {
                content: { blocks: [{ key: "a", type: "text", route: "content/a" }] },
                stage: { blocks: [{ key: "s", route: "stage/s" }] },
            },
        });
    });

    it("edits the blocks of any root block in the page state, keeping the others", async () => {
        renderEditPage("/pages/node-id/edit");

        await act(async () => {
            await callTool("edit_page_blocks", { operations: [{ operation: "hide", route: "content/a" }] });
        });

        expect(latestPageState?.document?.content.blocks).toEqual([{ ...textItem("a"), visible: false }]);
        expect(latestPageState?.document?.stage).toEqual({ blocks: [stageItem("s")] });
    });
});
