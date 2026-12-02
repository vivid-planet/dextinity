import { useCurrentRouteMatch } from "@dextinity/admin";
import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";
import { matchPath, useLocation } from "react-router";

import { useBlocksConfig } from "../blocks/config/BlocksConfigContext";
import { useBlockContext } from "../blocks/context/useBlockContext";
import type { BlockInterface } from "../blocks/types";
import { useContentScope } from "../contentScope/Provider";
import { useAiModeToolset } from "./AiModeToolsets";
import type { AiModeBlockRoot } from "./blockRoutes";
import { summarizeBlockStateForAiMode } from "./blockStateSummary";
import { type AiModePageTreeDocumentState, createPageTreeDocumentTools } from "./pageTreeDocumentTools";

type PageTreeDocumentPageState = {
    path?: string;
    document?: ({ __typename: string; id: string } & Record<string, unknown>) | null;
};

/** @experimental */
export type AiModePageTreeDocumentRootBlock = AiModeBlockRoot & {
    /**
     * Summarizes the root block for the agent where `summarizeBlockStateForAiMode` misses something, e.g.
     * `summarizeSeoBlockStateForAiMode` for the SEO settings.
     */
    summarize?: (block: BlockInterface, state: unknown, options: { route: string }) => unknown;
};

/**
 * Lets the AI Mode read the document of a page tree node open in its editor, and edit any of its blocks. Call it in the editor
 * with what `usePage` returns and the root blocks passed to `createUsePage`, named by their keys in the document.
 *
 * @experimental
 */
export function useAiModePageTreeDocumentToolset<PageState extends PageTreeDocumentPageState>({
    pageTreeNodeId,
    pageState,
    setPageState,
    hasChanges = false,
    rootBlocks,
    schemaNameExamples,
    defaultTab,
}: {
    pageTreeNodeId: string;
    pageState?: PageState;
    setPageState: Dispatch<SetStateAction<PageState | undefined>>;
    hasChanges?: boolean;
    /** The root blocks of the document, each named by its key in the document, e.g. "content". */
    rootBlocks: AiModePageTreeDocumentRootBlock[];
    /**
     * Block types whose name in block-meta differs from their type, for the agent's schema lookup, e.g. "'image' is the
     * 'DamImage' block".
     */
    schemaNameExamples?: string;
    /** The tab that is open when the URL names none, for an editor with tabs, e.g. "content". Leave it out for an editor without tabs. */
    defaultTab?: string;
}) {
    const routeUrl = useCurrentRouteMatch()?.url ?? "";
    const { pathname } = useLocation();
    const blockContext = useBlockContext();
    const { isBlockSupported } = useBlocksConfig();
    const { scope } = useContentScope();

    const document = pageState?.document;

    // Read by the block editing tool after planning, when the render's document may be outdated.
    const latestDocumentRef = useRef(document);
    useEffect(() => {
        latestDocumentRef.current = document;
    });

    const tabRouteMatch = defaultTab !== undefined ? matchPath({ path: `${routeUrl}/:tab`, end: false }, pathname) : null;
    // Nested block editing is URL-driven, so the route below the active tab identifies the selected block.
    const routeOfActiveTab = tabRouteMatch?.pathname ?? routeUrl;

    const state: AiModePageTreeDocumentState | null = document
        ? {
              pageTreeNodeId,
              documentType: document.__typename,
              documentId: document.id,
              path: pageState?.path,
              activeTab: defaultTab !== undefined ? (tabRouteMatch?.params.tab ?? defaultTab) : undefined,
              selectedBlockRoute: pathname.length > routeOfActiveTab.length ? pathname.slice(routeOfActiveTab.length) : undefined,
              hasChanges,
          }
        : null;

    useAiModeToolset(
        state && document
            ? {
                  id: "page",
                  description:
                      "The editor of the page open in the page tree. It has the page's unsaved changes, which the MCP server's get_page doesn't.",
                  context: state,
                  tools: createPageTreeDocumentTools({
                      state,
                      getDocumentSummary: () =>
                          Object.fromEntries(
                              rootBlocks.map(({ name, block, summarize = summarizeBlockStateForAiMode }) => [
                                  name,
                                  summarize(block, document[name], { route: name }),
                              ]),
                          ),
                      editableBlocks: {
                          roots: rootBlocks.map(({ name, block, schemaBlockName }) => ({ name, block, schemaBlockName })),
                          // As the admin's own block picker, which offers fewer blocks in some content scopes.
                          isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
                          blockContext,
                          getStates: () => {
                              const latestDocument = latestDocumentRef.current;
                              return latestDocument ? Object.fromEntries(rootBlocks.map(({ name }) => [name, latestDocument[name]])) : {};
                          },
                          // One update for the whole batch, so the page is marked as changed once rather than per operation.
                          updateStates: (changedStates) =>
                              setPageState((previous) =>
                                  previous?.document ? { ...previous, document: { ...previous.document, ...changedStates } } : previous,
                              ),
                      },
                      schemaNameExamples,
                  }),
              }
            : null,
    );
}
