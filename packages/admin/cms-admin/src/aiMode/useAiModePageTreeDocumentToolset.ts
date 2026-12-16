import { useCurrentRouteMatch } from "@dextinity/admin";
import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";
import { useLocation } from "react-router";

import { useBlocksConfig } from "../blocks/config/BlocksConfigContext";
import { useBlockContext } from "../blocks/context/useBlockContext";
import { decodePathSegment, getPathnameBelowUrl } from "../common/getPathnameBelowUrl";
import { useContentScope } from "../contentScope/Provider";
import { useAiModeToolset } from "./AiModeToolsets";
import type { AiModeBlockRoot } from "./blockRoutes";
import { summarizeBlockStateForAiMode } from "./blockStateSummary";
import {
    type AiModePageTreeDocumentState,
    createPageTreeDocumentTools,
    getDocumentTypeLabel,
    pageTreeDocumentToolsetId,
} from "./pageTreeDocumentTools";

/** @experimental */
export type AiModePageTreeDocumentTab = {
    /** The tab's key in the editor's `BlockAdminTabs`, e.g. "config". */
    key: string;
    /** The name of the root block the tab shows, e.g. "seo". Leave it out for a tab without a root block, e.g. the dependents. */
    rootBlock?: string;
};

type PageTreeDocumentPageState = {
    /** The ID of the page tree node the state was loaded for. Select it in the query of `createUsePage`. */
    id: string;
    path?: string;
    document?: ({ __typename: string; id: string } & Record<string, unknown>) | null;
};

/**
 * Lets the AI Mode read the document of a page tree node open in its editor, and edit any of its blocks, with tools named after
 * the document type, e.g. `get_page_state` and `edit_page_blocks`. Call it in the editor with what `usePage` returns and the
 * root blocks passed to `createUsePage`, named by their keys in the document.
 *
 * @experimental
 */
export function useAiModePageTreeDocumentToolset<PageState extends PageTreeDocumentPageState>({
    pageTreeNodeId,
    pageState,
    setPageState,
    hasChanges = false,
    rootBlocks,
    tabs,
    useCaseExamples,
}: {
    pageTreeNodeId: string;
    pageState?: PageState;
    setPageState: Dispatch<SetStateAction<PageState | undefined>>;
    hasChanges?: boolean;
    /** The root blocks of the document, each named by its key in the document, e.g. "content". */
    rootBlocks: AiModeBlockRoot[];
    /**
     * The tabs of the editor's `BlockAdminTabs`, in their order, so that the agent knows which root block and which block the user
     * has open. List every tab, as the URL of the first tab has no segment of its own. Leave it out for an editor without tabs.
     */
    tabs?: AiModePageTreeDocumentTab[];
    /**
     * Examples of the requests the block editing tool is for, completing "Use this tool whenever the user asks for anything in the
     * <document type> to be written, changed, or rearranged — e.g. …". Pass them for a document that isn't a page with sections,
     * e.g. "to switch a link from internal to external, or to change the page, URL, or email address it links to". By default, they
     * are those of a page, e.g. to rewrite a text, change a headline or an image, or add or remove a section.
     */
    useCaseExamples?: string;
}) {
    const routeUrl = useCurrentRouteMatch()?.url ?? "";
    const { pathname } = useLocation();
    const blockContext = useBlockContext();
    const { isBlockSupported } = useBlocksConfig();
    const { scope } = useContentScope();

    // The editor stays mounted when it opens another node, and keeps the previous node's state until the new one has loaded.
    const document = pageState?.id === pageTreeNodeId ? pageState.document : undefined;

    // Read by the block editing tool after planning, when the render's document may be outdated.
    const latestDocumentRef = useRef(document);
    useEffect(() => {
        latestDocumentRef.current = document;
    });

    const { activeRootBlock, selectedBlockRoute } = getOpenBlock({
        pathnameBelowEditor: getPathnameBelowUrl(pathname, routeUrl) ?? "",
        tabs,
        rootBlockNames: rootBlocks.map(({ name }) => name),
    });

    const state: AiModePageTreeDocumentState | null = document
        ? {
              pageTreeNodeId,
              documentType: document.__typename,
              documentId: document.id,
              path: pageState?.path,
              activeRootBlock,
              selectedBlockRoute,
              hasChanges,
          }
        : null;

    useAiModeToolset(
        state && document
            ? {
                  id: pageTreeDocumentToolsetId,
                  description: `The editor of the ${getDocumentTypeLabel(state.documentType)} open in the page tree. It has its unsaved changes, which the tools of the MCP server don't.`,
                  context: state,
                  targetId: pageTreeNodeId,
                  tools: createPageTreeDocumentTools({
                      state,
                      useCaseExamples,
                      getDocumentSummary: () =>
                          Object.fromEntries(
                              rootBlocks.map(({ name, block }) => [name, summarizeBlockStateForAiMode(block, document[name], { route: name })]),
                          ),
                      editableBlocks: {
                          roots: rootBlocks,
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
                  }),
              }
            : null,
    );
}

/**
 * Like `BlockAdminTabs`, the first segment below the editor is a tab only if it is the key of a later tab: the first tab is the
 * editor's URL itself. Nested block editing is URL-driven, so the path below the tab identifies the open block.
 */
function getOpenBlock({
    pathnameBelowEditor,
    tabs,
    rootBlockNames,
}: {
    pathnameBelowEditor: string;
    tabs?: AiModePageTreeDocumentTab[];
    rootBlockNames: string[];
}): { activeRootBlock?: string; selectedBlockRoute?: string } {
    let activeRootBlock: string | undefined;
    let pathnameBelowTab = pathnameBelowEditor;

    if (tabs && tabs.length > 0) {
        const [firstTab, ...otherTabs] = tabs;
        const firstSegment = pathnameBelowEditor.split("/")[1] ?? "";
        const otherTab = otherTabs.find(({ key }) => key === decodePathSegment(firstSegment));
        activeRootBlock = (otherTab ?? firstTab).rootBlock;
        if (otherTab) {
            pathnameBelowTab = pathnameBelowEditor.slice(firstSegment.length + 1);
        }
    } else if (rootBlockNames.length === 1) {
        activeRootBlock = rootBlockNames[0];
    }

    return { activeRootBlock, selectedBlockRoute: activeRootBlock && pathnameBelowTab ? pathnameBelowTab : undefined };
}
