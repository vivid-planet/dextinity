import type { AiModeToolsetOptions } from "@dextinity/cms-admin";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { IntlProvider } from "react-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FooterContentBlock } from "./blocks/FooterContentBlock";
import { EditFooterPage } from "./EditFooterPage";

const scope = { domain: "main", language: "en" };

const { aiModeToolset, saveFooter } = vi.hoisted(() => ({
    aiModeToolset: { current: null as AiModeToolsetOptions | null },
    saveFooter: vi.fn(),
}));

vi.mock("@dextinity/cms-admin", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@dextinity/cms-admin")>()),
    useAiModeToolset: (toolset: AiModeToolsetOptions | null) => {
        aiModeToolset.current = toolset;
    },
    useContentScope: () => ({ scope }),
    useContentScopeConfig: () => undefined,
    useSiteConfig: () => ({ blockPreviewBaseUrl: "" }),
    useBlockContext: () => ({}),
    useBlocksConfig: () => ({}),
    useSaveConflictQuery: () => ({ checkForConflicts: async () => false, dialogs: null }),
    BlockPreviewWithTabs: () => null,
    ContentScopeIndicator: () => null,
}));

vi.mock("@dextinity/admin", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@dextinity/admin")>()),
    Stack: ({ children }: PropsWithChildren) => <>{children}</>,
    StackToolbar: ({ children }: PropsWithChildren) => <>{children}</>,
    MainContent: ({ children }: PropsWithChildren) => <>{children}</>,
    useCurrentRouteMatch: () => undefined,
    SaveButton: ({ disabled, onClick }: { disabled: boolean; onClick: () => void }) => (
        <button disabled={disabled} onClick={onClick}>
            Save
        </button>
    ),
}));

const savedContent = { ...FooterContentBlock.state2Output(FooterContentBlock.defaultValues()), copyrightNotice: "© Old" };

// Stable across renders, as Apollo's result is, because the page loads its state whenever the data changes.
const footerQueryResult = {
    data: { footer: { id: "footer-id", content: savedContent, scope, updatedAt: "2026-01-01T00:00:00.000Z" } },
    refetch: vi.fn(),
    loading: false,
};

vi.mock("@apollo/client/react", () => ({
    useQuery: () => footerQueryResult,
    useMutation: () => [saveFooter, { loading: false, error: undefined }],
}));

const callTool = (name: string, args: Record<string, unknown> = {}) => {
    const tool = aiModeToolset.current?.tools?.find((candidate) => candidate.name === name);
    if (!tool) {
        throw new Error(`No tool "${name}"`);
    }
    return tool.handler(args, { clearTextSelection: vi.fn(), waitForOpenedPage: vi.fn() });
};

const renderEditFooterPage = () =>
    render(
        <IntlProvider locale="en">
            <EditFooterPage />
        </IntlProvider>,
    );

describe("EditFooterPage", () => {
    beforeEach(() => {
        saveFooter.mockClear();
    });

    it("reports the footer's content with the routes the edit tool takes", () => {
        renderEditFooterPage();

        expect(aiModeToolset.current?.context).toEqual({ hasChanges: false });
        expect(callTool("get_footer_state")).toMatchObject({
            hasChanges: false,
            content: { fields: { copyrightNotice: "© Old" }, childBlocks: { linkList: { route: "content/linkList" } } },
        });
    });

    it("tells the agent to update the content when it addresses a field by a route", async () => {
        renderEditFooterPage();

        await expect(
            callTool("edit_footer_blocks", { operations: [{ operation: "update", route: "content/copyrightNotice", props: { value: "© New" } }] }),
        ).rejects.toThrow(
            '"copyrightNotice" is a field of the block at "content", not a block that a route can address. To change it, update "content"',
        );
    });

    it("marks the tool's edits as unsaved changes, which the user saves", async () => {
        renderEditFooterPage();

        await act(async () => {
            await callTool("edit_footer_blocks", { operations: [{ operation: "update", route: "content", props: { copyrightNotice: "© New" } }] });
        });

        expect(aiModeToolset.current?.context).toEqual({ hasChanges: true });

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Save" }));
        });

        expect(saveFooter).toHaveBeenCalledWith({
            variables: { input: { content: { ...savedContent, copyrightNotice: "© New" } }, scope },
        });
    });
});
