import { gql } from "@apollo/client";
import {
    CrudMoreActionsMenu,
    FillSpace,
    Loading,
    MainContent,
    messages,
    RouterPrompt,
    RouterTab,
    RouterTabs,
    Toolbar,
    ToolbarItem,
    useStackApi,
} from "@dextinity/admin";
import { ArrowLeft } from "@dextinity/admin-icons";
import {
    type AiModeBlockRoot,
    BlockAdminComponentRoot,
    ContentScopeIndicator,
    createUsePage,
    PageName,
    TranslateContentMenuItem,
    useAiModePageTreeDocumentToolset,
} from "@dextinity/cms-admin";
import { IconButton } from "@mui/material";
import { LinkBlock } from "@src/common/blocks/LinkBlock";
import { useIntl } from "react-intl";

import type { GQLEditLinkQuery, GQLEditLinkQueryVariables, GQLUpdateLinkMutation, GQLUpdateLinkMutationVariables } from "./EditLink.generated";

const usePage = createUsePage({
    rootBlocks: {
        content: LinkBlock,
    },
    pageType: "Link",
})<GQLEditLinkQuery, GQLEditLinkQueryVariables, GQLUpdateLinkMutation["saveLink"], GQLUpdateLinkMutationVariables>({
    getQuery: gql`
        query EditLink($id: ID!) {
            page: pageTreeNode(id: $id) {
                id
                name
                slug
                path
                parentId
                document {
                    ... on DocumentInterface {
                        id
                        updatedAt
                    }
                    __typename
                    ... on Link {
                        content
                    }
                }
            }
        }
    `,
    updateMutation: gql`
        mutation UpdateLink($pageId: ID!, $input: LinkInput!, $lastUpdatedAt: DateTime, $attachedPageTreeNodeId: ID!) {
            saveLink(id: $pageId, input: $input, lastUpdatedAt: $lastUpdatedAt, attachedPageTreeNodeId: $attachedPageTreeNodeId) {
                id
                content
                updatedAt
            }
        }
    `,
});

const aiModeRootBlocks: AiModeBlockRoot[] = [{ name: "content", block: LinkBlock, schemaBlockName: "Link" }];

interface Props {
    id: string;
}

export const EditLink = ({ id }: Props) => {
    const intl = useIntl();
    const stackApi = useStackApi();

    const {
        pageState: linkState,
        setPageState: setLinkState,
        rootBlocksApi,
        hasChanges,
        loading,
        dialogs,
        pageSaveButton,
        handleSavePage,
        translateContent,
    } = usePage({
        pageId: id,
    });

    useAiModePageTreeDocumentToolset({
        pageTreeNodeId: id,
        pageState: linkState,
        setPageState: setLinkState,
        hasChanges,
        rootBlocks: aiModeRootBlocks,
        useCaseExamples:
            "to switch the link to another type, e.g. from an internal to an external link, or to change what it links to: the page, the URL, the file, the news, the email address, or the phone number",
    });

    const handleSaveAction = async () => {
        try {
            await handleSavePage();
            return true;
        } catch {
            return false;
        }
    };

    if (loading) {
        return <Loading behavior="fillPageHeight" />;
    }

    if (!linkState) {
        return null;
    }

    return (
        <>
            {hasChanges && (
                <RouterPrompt
                    message={(location) => {
                        return intl.formatMessage(messages.saveUnsavedChanges);
                    }}
                    saveAction={handleSaveAction}
                />
            )}
            <Toolbar scopeIndicator={<ContentScopeIndicator />}>
                <ToolbarItem>
                    <IconButton onClick={stackApi?.goBack}>
                        <ArrowLeft />
                    </IconButton>
                </ToolbarItem>
                <PageName pageId={id} />
                <FillSpace />
                <ToolbarItem>
                    <CrudMoreActionsMenu
                        overallActions={[<TranslateContentMenuItem key="translate" translateContent={translateContent} disabled={!linkState} />]}
                    />
                </ToolbarItem>
                <ToolbarItem>{pageSaveButton}</ToolbarItem>
            </Toolbar>
            <MainContent>
                <RouterTabs>
                    <RouterTab label={intl.formatMessage(messages.content)} path="">
                        <BlockAdminComponentRoot>{rootBlocksApi.content.adminUI}</BlockAdminComponentRoot>
                    </RouterTab>
                </RouterTabs>
            </MainContent>
            {dialogs}
        </>
    );
};
