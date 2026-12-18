import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import {
    Alert,
    Button,
    CrudMoreActionsMenu,
    FillSpace,
    MainContent,
    messages,
    SaveButton,
    Stack,
    StackToolbar,
    ToolbarActions,
    ToolbarTitleItem,
    Tooltip,
    useCurrentRouteMatch,
    useSnackbarApi,
} from "@dextinity/admin";
import { OpenNewTabAlternative, Send } from "@dextinity/admin-icons";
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
import { Snackbar } from "@mui/material";
import type { WelcomeEmailContentBlockInput } from "@src/blocks.generated";
import { deepEqual } from "fast-equals";
import { type JSX, useEffect, useRef, useState } from "react";
import { FormattedMessage } from "react-intl";

import { WelcomeEmailContentBlock } from "./blocks/WelcomeEmailContentBlock";
import {
    type GQLCheckForChangesWelcomeEmailQuery,
    type GQLCheckForChangesWelcomeEmailQueryVariables,
    type GQLSaveWelcomeEmailMutation,
    type GQLSaveWelcomeEmailMutationVariables,
    type GQLSendWelcomeEmailTestMailMutation,
    type GQLSendWelcomeEmailTestMailMutationVariables,
    type GQLWelcomeEmailQuery,
    type GQLWelcomeEmailQueryVariables,
    namedOperations,
} from "./EditWelcomeEmailPage.generated";

const lastSavedVersionHint = <FormattedMessage id="welcomeEmail.edit.lastSavedVersionHint" defaultMessage="Uses the last saved version" />;

export function EditWelcomeEmailPage(): JSX.Element | null {
    const { scope } = useContentScope();
    const siteConfig = useSiteConfig({ scope });
    const snackbarApi = useSnackbarApi();
    const [welcomeEmailState, setWelcomeEmailState] = useState<BlockState<typeof WelcomeEmailContentBlock>>(WelcomeEmailContentBlock.defaultValues());
    const [hasChanges, setHasChanges] = useState(false);
    const [referenceContent, setReferenceContent] = useState<WelcomeEmailContentBlockInput | null>(null);
    const routeUrl = useCurrentRouteMatch()?.url ?? "";
    const previewApi = useBlockPreview();
    const blockContext = useBlockContext();
    const { isBlockSupported } = useBlocksConfig();

    // Read by the block editing tool after planning, when the render's state may be outdated.
    const latestWelcomeEmailStateRef = useRef(welcomeEmailState);
    useEffect(() => {
        latestWelcomeEmailStateRef.current = welcomeEmailState;
    });

    useContentScopeConfig({ redirectPathAfterChange: "/newsletter/welcome-email" });

    const { data, refetch, loading } = useQuery<GQLWelcomeEmailQuery, GQLWelcomeEmailQueryVariables>(welcomeEmailQuery, {
        variables: { scope },
        notifyOnNetworkStatusChange: false,
    });

    const saveConflict = useSaveConflictQuery<GQLCheckForChangesWelcomeEmailQuery, GQLCheckForChangesWelcomeEmailQueryVariables>(
        checkForChangesQuery,
        {
            variables: { scope },
            resolveHasConflict: (checkForChangesData) => {
                return resolveHasSaveConflict(data?.welcomeEmail?.updatedAt, checkForChangesData?.welcomeEmail?.updatedAt);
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

    const [update, { loading: saving, error: hasSaveErrors }] = useMutation<GQLSaveWelcomeEmailMutation, GQLSaveWelcomeEmailMutationVariables>(
        saveWelcomeEmailMutation,
        { refetchQueries: !data?.welcomeEmail ? [namedOperations.Query.WelcomeEmail] : [] },
    );

    const [sendTestMail, { loading: sendingTestMail }] = useMutation<
        GQLSendWelcomeEmailTestMailMutation,
        GQLSendWelcomeEmailTestMailMutationVariables
    >(sendWelcomeEmailTestMailMutation, {
        onCompleted: () => {
            snackbarApi.showSnackbar(
                <Snackbar autoHideDuration={5000}>
                    <Alert severity="success">
                        <FormattedMessage id="welcomeEmail.edit.sendTestMail.success" defaultMessage="Test mail sent to Mailpit" />
                    </Alert>
                </Snackbar>,
            );
        },
        onError: () => {
            snackbarApi.showSnackbar(
                <Snackbar autoHideDuration={5000}>
                    <Alert severity="error">
                        <FormattedMessage id="welcomeEmail.edit.sendTestMail.error" defaultMessage="Failed to send test mail" />
                    </Alert>
                </Snackbar>,
            );
        },
    });

    useEffect(() => {
        if (data) {
            if (data.welcomeEmail) {
                const content = WelcomeEmailContentBlock.input2State(data.welcomeEmail.content);
                setWelcomeEmailState(content);
                setReferenceContent(WelcomeEmailContentBlock.state2Output(content));
            } else {
                const state = WelcomeEmailContentBlock.defaultValues();
                setWelcomeEmailState(state);
                setReferenceContent(WelcomeEmailContentBlock.state2Output(state));
            }
        }
    }, [data]);

    useEffect(() => {
        const equal = deepEqual(referenceContent, welcomeEmailState ? WelcomeEmailContentBlock.state2Output(welcomeEmailState) : null);
        setHasChanges(!equal);
    }, [welcomeEmailState, referenceContent]);

    useAiModeToolset(
        loading
            ? null
            : {
                  id: "welcomeEmail",
                  description:
                      "The editor of the email that welcomes new newsletter subscribers of the current content scope. It has the email's unsaved changes, which sending a test mail and opening the email in the site don't use until they are saved.",
                  context: { hasChanges },
                  tools: [
                      {
                          name: "get_welcome_email_state",
                          description:
                              "Get the content of the welcome email as the user edits it, including unsaved changes: its blocks, e.g. headings, texts, images, and buttons, with the route of every block, the fields of every block by name, and the texts of its rich text. Use this whenever the user asks about the welcome email. To change any of it, pass the routes it reports to edit_welcome_email_blocks.",
                          inputSchema: { type: "object", properties: {} },
                          readOnlyHint: true,
                          handler: () => ({
                              hasChanges,
                              content: summarizeBlockStateForAiMode(WelcomeEmailContentBlock, welcomeEmailState, { route: "content" }),
                          }),
                      },
                      createAiModeEditBlocksTool({
                          name: "edit_welcome_email_blocks",
                          description:
                              "Change the welcome email of the current content scope: insert, update, remove, move, hide, and show its blocks, and update the fields of any block, however deeply it is nested. " +
                              "Use this tool whenever the user asks for anything in the welcome email to be written, changed, or rearranged, e.g. to write or rewrite a text, shorten, translate, or correct it, change a heading, button, or image, or add or remove a section.",
                          contentName: "the welcome email",
                          stateToolName: "get_welcome_email_state",
                          roots: [{ name: "content", block: WelcomeEmailContentBlock, schemaBlockName: "WelcomeEmailContent" }],
                          // As the admin's own block picker, which offers fewer blocks in some content scopes.
                          isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
                          blockContext,
                          getStates: () => ({ content: latestWelcomeEmailStateRef.current }),
                          updateStates: ({ content }) => setWelcomeEmailState(content as BlockState<typeof WelcomeEmailContentBlock>),
                      }),
                  ],
              },
    );

    if (loading) {
        return null;
    }

    const handleSave = async () => {
        const hasSaveConflict = await saveConflict.checkForConflicts();
        if (hasSaveConflict) {
            return; // dialogs open for the user to handle the conflict
        }

        const input = { content: WelcomeEmailContentBlock.state2Output(welcomeEmailState) };
        await update({
            variables: { input, scope },
        });
    };

    const hasSavedEmail = data?.welcomeEmail != null;

    const handleOpenInSite = () => {
        const renderUrl = `${siteConfig.url}/api/render-welcome-email?domain=${scope.domain}&language=${scope.language}`;
        window.open(renderUrl, "_blank", "noopener,noreferrer");
    };

    const handleSendTestMail = () => {
        sendTestMail({ variables: { scope } }).catch(() => {
            // Error feedback is handled by the mutation's onError callback.
        });
    };

    const tabs = [
        {
            key: "content",
            label: <FormattedMessage {...messages.content} />,
            content: (
                <BlockAdminComponentRoot>
                    <WelcomeEmailContentBlock.AdminComponent state={welcomeEmailState} updateState={setWelcomeEmailState} />
                </BlockAdminComponentRoot>
            ),
        },
    ];

    const previewState = WelcomeEmailContentBlock.createPreviewState(welcomeEmailState, {
        ...blockContext,
        parentUrl: routeUrl,
        showVisibleOnly: previewApi.showOnlyVisible,
    });

    return (
        <Stack topLevelTitle={null}>
            <StackToolbar scopeIndicator={<ContentScopeIndicator />}>
                <ToolbarTitleItem>
                    <FormattedMessage id="welcomeEmail.edit.toolbarTitle" defaultMessage="Edit welcome email" />
                </ToolbarTitleItem>
                <FillSpace />
                <ToolbarActions>
                    {data?.welcomeEmail && (
                        <CrudMoreActionsMenu
                            overallActions={[
                                <ActionLogMenuItem key="actionLog" openIn="dialog" entity="WelcomeEmail" entityId={data.welcomeEmail.id} />,
                            ]}
                        />
                    )}
                    <Tooltip title={hasChanges ? lastSavedVersionHint : ""}>
                        <Button variant="outlined" startIcon={<OpenNewTabAlternative />} disabled={!hasSavedEmail} onClick={handleOpenInSite}>
                            <FormattedMessage id="welcomeEmail.edit.openInSite" defaultMessage="Open in site" />
                        </Button>
                    </Tooltip>
                    <Tooltip title={hasChanges ? lastSavedVersionHint : ""}>
                        <Button variant="outlined" startIcon={<Send />} disabled={!hasSavedEmail || sendingTestMail} onClick={handleSendTestMail}>
                            <FormattedMessage id="welcomeEmail.edit.sendTestMail" defaultMessage="Send test mail" />
                        </Button>
                    </Tooltip>
                    <SaveButton disabled={!hasChanges} loading={saving} hasErrors={hasSaveErrors != null} onClick={handleSave} />
                </ToolbarActions>
            </StackToolbar>
            <MainContent disablePaddingBottom>
                <BlockPreviewWithTabs
                    previewUrl={`${siteConfig.blockPreviewBaseUrl}/welcome-email`}
                    previewState={previewState}
                    previewApi={previewApi}
                >
                    {tabs}
                </BlockPreviewWithTabs>
            </MainContent>
            {saveConflict.dialogs}
        </Stack>
    );
}

const welcomeEmailQuery = gql`
    query WelcomeEmail($scope: WelcomeEmailScopeInput!) {
        welcomeEmail(scope: $scope) {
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

const saveWelcomeEmailMutation = gql`
    mutation SaveWelcomeEmail($input: WelcomeEmailInput!, $scope: WelcomeEmailScopeInput!) {
        saveWelcomeEmail(input: $input, scope: $scope) {
            id
            content
            updatedAt
        }
    }
`;

const checkForChangesQuery = gql`
    query CheckForChangesWelcomeEmail($scope: WelcomeEmailScopeInput!) {
        welcomeEmail(scope: $scope) {
            updatedAt
        }
    }
`;

const sendWelcomeEmailTestMailMutation = gql`
    mutation SendWelcomeEmailTestMail($scope: WelcomeEmailScopeInput!) {
        sendWelcomeEmailTestMail(scope: $scope)
    }
`;
