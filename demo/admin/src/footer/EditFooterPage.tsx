import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import {
    CrudMoreActionsMenu,
    FillSpace,
    MainContent,
    messages,
    SaveButton,
    Stack,
    StackToolbar,
    ToolbarActions,
    ToolbarTitleItem,
    useCurrentRouteMatch,
} from "@dextinity/admin";
import {
    ActionLogMenuItem,
    BlockAdminComponentRoot,
    BlockPreviewWithTabs,
    type BlockState,
    ContentScopeIndicator,
    createAiModeEditBlocksTool,
    resolveHasSaveConflict,
    summarizeBlockStateForAiMode,
    useAiModeToolset,
    useBlockContext,
    useBlockPreview,
    useBlocksConfig,
    useContentScope,
    useContentScopeConfig,
    useSaveConflictQuery,
    useSiteConfig,
} from "@dextinity/cms-admin";
import type { FooterContentBlockInput } from "@src/blocks.generated";
import { deepEqual } from "fast-equals";
import { type JSX, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";

import { FooterContentBlock } from "./blocks/FooterContentBlock";
import {
    type GQLCheckForChangesFooterQuery,
    type GQLCheckForChangesFooterQueryVariables,
    type GQLFooterQuery,
    type GQLFooterQueryVariables,
    type GQLSaveFooterMutation,
    type GQLSaveFooterMutationVariables,
    namedOperations,
} from "./EditFooterPage.generated";

export function EditFooterPage(): JSX.Element | null {
    const { scope } = useContentScope();
    const siteConfig = useSiteConfig({ scope });
    const [footerState, setFooterState] = useState<BlockState<typeof FooterContentBlock>>(FooterContentBlock.defaultValues());
    const [hasChanges, setHasChanges] = useState(false);
    const [referenceContent, setReferenceContent] = useState<FooterContentBlockInput | null>(null);
    const routeUrl = useCurrentRouteMatch()?.url ?? "";
    const previewApi = useBlockPreview();
    const blockContext = useBlockContext();
    const { isBlockSupported } = useBlocksConfig();

    // Read by the block editing tool after planning, when the render's state may be outdated.
    const latestFooterStateRef = useRef(footerState);
    useEffect(() => {
        latestFooterStateRef.current = footerState;
    });

    useContentScopeConfig({ redirectPathAfterChange: "/project-snips/footer" });

    const { data, refetch, loading } = useQuery<GQLFooterQuery, GQLFooterQueryVariables>(footerQuery, {
        variables: {
            scope,
        },
        notifyOnNetworkStatusChange: false,
    });

    const saveConflict = useSaveConflictQuery<GQLCheckForChangesFooterQuery, GQLCheckForChangesFooterQueryVariables>(
        checkForChangesQuery,
        {
            variables: {
                scope,
            },
            resolveHasConflict: (checkForChangesData) => {
                return resolveHasSaveConflict(data?.footer?.updatedAt, checkForChangesData?.footer?.updatedAt);
            },
        },
        {
            hasChanges,
            loadLatestVersion: async () => {
                await refetch();
            },
            onDiscardButtonPressed: async () => {
                await refetch();
            },
        },
    );

    const [update, { loading: saving, error: hasSaveErrors }] = useMutation<GQLSaveFooterMutation, GQLSaveFooterMutationVariables>(
        saveFooterMutation,
        { refetchQueries: !data?.footer ? [namedOperations.Query.Footer] : [] },
    );

    useEffect(() => {
        if (data) {
            if (data.footer) {
                const content = FooterContentBlock.input2State(data.footer.content);
                setFooterState(content);
                setReferenceContent(FooterContentBlock.state2Output(content));
            } else {
                const state = FooterContentBlock.defaultValues();
                setFooterState(state);
                setReferenceContent(FooterContentBlock.state2Output(state));
            }
        }
    }, [data]);

    useEffect(() => {
        const equal = deepEqual(referenceContent, footerState ? FooterContentBlock.state2Output(footerState) : null);
        setHasChanges(!equal);
    }, [footerState, referenceContent]);

    useAiModeToolset(
        loading
            ? null
            : {
                  id: "footer",
                  description: "The editor of the footer of the current content scope. It has the footer's unsaved changes.",
                  context: { hasChanges },
                  tools: [
                      {
                          name: "get_footer_state",
                          description:
                              "Get the content of the footer as the user edits it, including unsaved changes: its own fields by name ('fields'), e.g. the caption and the copyright notice, which an update of the route 'content' sets in its props, the blocks inside it, e.g. the rich text, the image, and the link list, with their routes ('childBlocks'), the texts of its rich text, and its links with the route of every link. Use this whenever the user asks about the footer. To change any of it, pass the routes it reports to edit_footer_blocks.",
                          inputSchema: { type: "object", properties: {} },
                          readOnlyHint: true,
                          handler: () => ({
                              hasChanges,
                              content: summarizeBlockStateForAiMode(FooterContentBlock, footerState, { route: "content" }),
                          }),
                      },
                      createAiModeEditBlocksTool({
                          name: "edit_footer_blocks",
                          description:
                              "Change the footer of the current content scope: update its text, image, caption, and copyright notice, and insert, update, remove, move, hide, and show its links. " +
                              "Use this tool whenever the user asks for anything in the footer to be written, changed, or rearranged, e.g. to rewrite or translate a text, or to add a link.",
                          contentName: "the footer",
                          stateToolName: "get_footer_state",
                          roots: [{ name: "content", block: FooterContentBlock, schemaBlockName: "FooterContent" }],
                          // As the admin's own block picker, which offers fewer blocks in some content scopes.
                          isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
                          blockContext,
                          getStates: () => ({ content: latestFooterStateRef.current }),
                          updateStates: ({ content }) => setFooterState(content as BlockState<typeof FooterContentBlock>),
                      }),
                  ],
              },
    );

    if (loading) {
        return null;
    }

    const handleSavePage = async () => {
        const hasSaveConflict = await saveConflict.checkForConflicts();
        if (hasSaveConflict) {
            return; // dialogs open for the user to handle the conflict
        }

        const input = { content: FooterContentBlock.state2Output(footerState) };
        await update({
            variables: { input, scope },
        });
    };

    const tabs = [
        {
            key: "content",
            label: <FormattedMessage {...messages.content} />,
            content: (
                <BlockAdminComponentRoot>
                    <FooterContentBlock.AdminComponent state={footerState} updateState={setFooterState} />
                </BlockAdminComponentRoot>
            ),
        },
    ];

    const previewState = FooterContentBlock.createPreviewState(footerState, {
        ...blockContext,
        parentUrl: routeUrl,
        showVisibleOnly: previewApi.showOnlyVisible,
    });

    return (
        <Stack topLevelTitle={null}>
            <StackToolbar scopeIndicator={<ContentScopeIndicator />}>
                <ToolbarTitleItem>
                    <FormattedMessage id="footers.edit.toolbarTitle" defaultMessage="Edit footer" />
                </ToolbarTitleItem>
                <FillSpace />
                <ToolbarActions>
                    {data?.footer && (
                        <CrudMoreActionsMenu
                            overallActions={[<ActionLogMenuItem key="actionLog" openIn="dialog" entity="Footer" entityId={data.footer.id} />]}
                        />
                    )}
                    <SaveButton disabled={!hasChanges} loading={saving} hasErrors={hasSaveErrors != null} onClick={handleSavePage} />
                </ToolbarActions>
            </StackToolbar>
            <MainContent disablePaddingBottom>
                <BlockPreviewWithTabs previewUrl={`${siteConfig.blockPreviewBaseUrl}/footer`} previewState={previewState} previewApi={previewApi}>
                    {tabs}
                </BlockPreviewWithTabs>
            </MainContent>
            {saveConflict.dialogs}
        </Stack>
    );
}

const footerQuery = gql`
    query Footer($scope: FooterScopeInput!) {
        footer(scope: $scope) {
            id
            content
            scope {
                domain
                language
            }
            updatedAt
        }
    }
`;

const saveFooterMutation = gql`
    mutation SaveFooter($input: FooterInput!, $scope: FooterScopeInput!) {
        saveFooter(input: $input, scope: $scope) {
            id
            content
            updatedAt
        }
    }
`;

const checkForChangesQuery = gql`
    query CheckForChangesFooter($scope: FooterScopeInput!) {
        footer(scope: $scope) {
            updatedAt
        }
    }
`;
