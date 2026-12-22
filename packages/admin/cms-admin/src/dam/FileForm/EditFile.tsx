import { useApolloClient, useQuery } from "@apollo/client/react";
import {
    CrudMoreActionsMenu,
    FieldSet,
    FillSpace,
    FinalForm,
    FinalFormSaveButton,
    Loading,
    LocalErrorScopeApolloContext,
    MainContent,
    RouterTab,
    RouterTabs,
    Toolbar,
    ToolbarActions,
    ToolbarBackButton,
    ToolbarItem,
    ToolbarTitleItem,
} from "@dextinity/admin";
import { Time } from "@dextinity/admin-icons";
import { Card, CardContent, Typography } from "@mui/material";
import { styled } from "@mui/material/styles";
import { format } from "date-fns";
import { deepEqual } from "fast-equals";
import { type ReactNode, useCallback, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { Link as RouterLink } from "react-router";
import ReactSplit from "react-split";

import { ActionLogDialog } from "../../actionLog/actionLog/actionLogDialog/ActionLogDialog";
import { AiModeFormToolset } from "../../aiMode/AiModeFormToolset";
import type { AiModeFormField } from "../../aiMode/formTools";
import { fullCropArea } from "../../common/image/cropArea";
import { useContentScope } from "../../contentScope/Provider";
import { DependentsList } from "../../dependencies/DependentsList";
import { useEntityMetaConfig } from "../../entities/entityMetaConfig";
import type { GQLDamFileAiContentType, GQLFocalPoint, GQLImageCropAreaInput, GQLLicenseInput } from "../../graphql.generated";
import { useUserPermissionCheck } from "../../userPermissions/hooks/currentUser";
import { useDamConfig, useVideoPerformanceWarning } from "../config/damConfig";
import { useDamAcceptedMimeTypes } from "../config/useDamAcceptedMimeTypes";
import { useDamScope } from "../config/useDamScope";
import { useIsDamAiModeEnabled } from "../DamAiModeContext";
import { damFileAiModeEntityName } from "../damAiModeTools";
import { ArchivedTag } from "../DataGrid/tags/ArchivedTag";
import { LicenseValidityTags } from "../DataGrid/tags/LicenseValidityTags";
import { MediaAlternativesGrid } from "../mediaAlternatives/MediaAlternativesGrid";
import { VideoPerformanceWarningAlert } from "../VideoPerformanceWarningAlert";
import Duplicates from "./Duplicates";
import { damFileDependentsQuery, damFileDetailQuery, updateDamFileMutation } from "./EditFile.gql";
import type { GQLDamFileDetailFragment, GQLDamFileDetailQuery, GQLDamFileDetailQueryVariables } from "./EditFile.gql.generated";
import { FilePreview } from "./FilePreview";
import { FileSettingsFields } from "./FileSettingsFields";
import { ImageInfos } from "./ImageInfos";
import type { LicenseType } from "./licenseType";

export interface EditImageFormValues {
    focalPoint: GQLFocalPoint;
    crop: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

export interface EditFileFormValues extends EditImageFormValues {
    name: string;
    altText?: string | null;
    aiContentType?: GQLDamFileAiContentType | null;
    title?: string | null;
    license?: Omit<GQLLicenseInput, "type"> & {
        type: LicenseType;
    };
}

interface EditFormProps {
    id: string;
    contentScopeIndicator?: ReactNode;
}

const useInitialValues = (id: string) => {
    const { loading, data, error } = useQuery<GQLDamFileDetailQuery, GQLDamFileDetailQueryVariables>(damFileDetailQuery, {
        variables: { id: id },
        skip: !id,
        context: LocalErrorScopeApolloContext,
    });
    return { loading, data, error };
};

const EditFile = ({ id, contentScopeIndicator }: EditFormProps) => {
    const { match: scopeMatch } = useContentScope();
    const initialValues = useInitialValues(id);
    const file = initialValues.data?.damFile;

    if (initialValues.loading) {
        return <Loading behavior="fillPageHeight" />;
    } else if (initialValues.error || file === undefined) {
        return (
            <Card>
                <CardContent>
                    <Typography color="error">
                        <FormattedMessage
                            id="dextinity.dam.file.failedToLoad"
                            defaultMessage="Failed to load file. <link>Go to Assets</link>"
                            values={{
                                link: (chunks) => <RouterLink to={`${scopeMatch.url}/assets`}>{chunks}</RouterLink>,
                            }}
                        />
                    </Typography>
                </CardContent>
            </Card>
        );
    }

    return <EditFileInner file={file} id={id} contentScopeIndicator={contentScopeIndicator} />;
};

export type DamFileDetails = GQLDamFileDetailFragment;

interface EditFileInnerProps {
    file: DamFileDetails;
    id: string;
    contentScopeIndicator?: ReactNode;
}

const EditFileInner = ({ file, id, contentScopeIndicator }: EditFileInnerProps) => {
    const entityMetaConfig = useEntityMetaConfig();
    const acceptedMimeTypes = useDamAcceptedMimeTypes();
    const intl = useIntl();
    const damConfig = useDamConfig();
    const { isVideoTooLarge } = useVideoPerformanceWarning();
    const apolloClient = useApolloClient();
    const isAllowed = useUserPermissionCheck();
    const damScope = useDamScope();
    const [isActionLogOpen, setIsActionLogOpen] = useState(false);

    const onSubmit = useCallback(
        async (values: EditFileFormValues) => {
            let cropArea: GQLImageCropAreaInput;

            if (values.focalPoint === "SMART") {
                cropArea = {
                    focalPoint: "SMART",
                    x: null,
                    y: null,
                    width: null,
                    height: null,
                };
            } else if (values.crop.width && values.crop.height) {
                cropArea = {
                    focalPoint: values.focalPoint,
                    x: values.crop.x,
                    y: values.crop.y,
                    width: Math.ceil(values.crop.width),
                    height: Math.ceil(values.crop.height),
                };
            } else {
                cropArea = {
                    focalPoint: values.focalPoint,
                    ...fullCropArea,
                };
            }

            await apolloClient.mutate({
                mutation: updateDamFileMutation,
                variables: {
                    id,
                    input: {
                        name: values.name,
                        altText: values.altText ?? null,
                        aiContentType: values.aiContentType ?? null,
                        title: values.title ?? null,
                        image: {
                            cropArea,
                        },
                        license: values.license?.type === "NO_LICENSE" ? null : { ...values.license, type: values.license?.type },
                        folderId: file.folder?.id ?? null,
                    },
                },
            });
        },
        [apolloClient, file.folder?.id, id],
    );

    const initialBlockListWidth = 100 / 3;
    const initialPreviewWidth = 100 - initialBlockListWidth;

    const isAiModeEnabled = useIsDamAiModeEnabled();
    const aiModeFields: AiModeFormField[] = [
        {
            name: "altText",
            label: intl.formatMessage({ id: "dextinity.dam.file.altText", defaultMessage: "Alternative Text" }),
            description: "Describes the file for people who can't see it, e.g. for screen readers.",
            type: "text",
        },
        { name: "title", label: intl.formatMessage({ id: "dextinity.dam.file.title", defaultMessage: "Title" }), type: "text" },
        ...(damConfig.enableLicenseFeature
            ? ([
                  {
                      name: "license.type",
                      label: intl.formatMessage({ id: "dextinity.dam.file.type", defaultMessage: "Type" }),
                      type: "select",
                      options: [
                          { value: "NO_LICENSE", label: "-" },
                          {
                              value: "ROYALTY_FREE",
                              label: intl.formatMessage({ id: "dextinity.dam.file.licenseType.royaltyFree", defaultMessage: "Royalty free" }),
                          },
                          {
                              value: "RIGHTS_MANAGED",
                              label: intl.formatMessage({ id: "dextinity.dam.file.licenseType.rightsManaged", defaultMessage: "Rights managed" }),
                          },
                      ],
                  },
                  {
                      name: "license.details",
                      label: intl.formatMessage({ id: "dextinity.dam.file.licenseDetails", defaultMessage: "License details" }),
                      type: "text",
                  },
                  {
                      name: "license.author",
                      label: intl.formatMessage({ id: "dextinity.dam.file.creatorOrAuthor", defaultMessage: "Creator/Author" }),
                      type: "text",
                  },
                  {
                      name: "license.durationFrom",
                      label: intl.formatMessage({ id: "dextinity.dam.file.licenseDurationFrom", defaultMessage: "From" }),
                      type: "date",
                  },
                  {
                      name: "license.durationTo",
                      label: intl.formatMessage({ id: "dextinity.dam.file.licenseDurationTo", defaultMessage: "To" }),
                      type: "date",
                  },
              ] satisfies AiModeFormField[])
            : []),
    ];

    return (
        <FinalForm<EditFileFormValues>
            mode="edit"
            onSubmit={onSubmit}
            initialValues={{
                name: file.name,
                focalPoint: file.image?.cropArea.focalPoint ?? "SMART",
                crop: {
                    width: file.image?.cropArea.width ?? 100,
                    height: file.image?.cropArea.height ?? 100,
                    x: file.image?.cropArea.x ?? 0,
                    y: file.image?.cropArea.y ?? 0,
                },
                altText: file.altText,
                aiContentType: file.aiContentType,
                title: file.title,
                license: {
                    type: file.license?.type ?? "NO_LICENSE",
                    details: file.license?.details,
                    author: file.license?.author,
                    durationFrom: file.license?.durationFrom ? format(new Date(file.license.durationFrom), "yyyy-MM-dd") : undefined,
                    durationTo: file.license?.durationTo ? format(new Date(file.license.durationTo), "yyyy-MM-dd") : undefined,
                },
            }}
            initialValuesEqual={(prevValues, newValues) => deepEqual(prevValues, newValues)}
        >
            {() => (
                <>
                    {isAiModeEnabled && (
                        <AiModeFormToolset entityName={damFileAiModeEntityName} entityLabel="DAM file" id={id} fields={aiModeFields} />
                    )}
                    <Toolbar scopeIndicator={contentScopeIndicator}>
                        <ToolbarBackButton />
                        <ToolbarTitleItem>{file.name}</ToolbarTitleItem>
                        {file.archived && (
                            <ToolbarItem>
                                <ArchivedTag />
                            </ToolbarItem>
                        )}
                        {damConfig.enableLicenseFeature &&
                            (file.license?.isNotValidYet || file.license?.expiresWithinThirtyDays || file.license?.hasExpired) && (
                                <ToolbarItem>
                                    <LicenseValidityTags
                                        expirationDate={file.license?.expirationDate ? new Date(file.license.expirationDate) : undefined}
                                        isNotValidYet={file.license?.isNotValidYet}
                                        expiresWithinThirtyDays={file.license?.expiresWithinThirtyDays}
                                        hasExpired={file.license?.hasExpired}
                                    />
                                </ToolbarItem>
                            )}
                        <FillSpace />
                        <ToolbarActions>
                            <CrudMoreActionsMenu
                                overallActions={[
                                    {
                                        label: <FormattedMessage id="dextinity.actionLogButton.title" defaultMessage="Action Log" />,
                                        icon: <Time />,
                                        onClick: () => setIsActionLogOpen(true),
                                    },
                                ]}
                            />
                            <ActionLogDialog
                                entity="DamFile"
                                entityId={file.id}
                                name={file.name}
                                scope={damScope}
                                open={isActionLogOpen}
                                onClose={() => setIsActionLogOpen(false)}
                            />
                            <FinalFormSaveButton />
                        </ToolbarActions>
                    </Toolbar>
                    <MainContent>
                        {isVideoTooLarge(file) && <VideoPerformanceWarningAlert sx={{ marginBottom: 4 }} />}
                        <ReactSplit sizes={[initialPreviewWidth, initialBlockListWidth]} minSize={360} gutterSize={40} style={{ display: "flex" }}>
                            <StickyScrollWrapper>
                                <FilePreview file={file} />
                            </StickyScrollWrapper>
                            <RouterTabs>
                                <RouterTab
                                    key="settings"
                                    label={intl.formatMessage({ id: "dextinity.dam.file.settings", defaultMessage: "Settings" })}
                                    path=""
                                >
                                    <FileSettingsFields file={file} />
                                </RouterTab>
                                {file.image !== null && (
                                    <RouterTab
                                        key="infos"
                                        label={intl.formatMessage({ id: "dextinity.dam.file.infos", defaultMessage: "Infos" })}
                                        path="/infos"
                                    >
                                        <ImageInfos
                                            imageInfos={{
                                                width: file.image.width,
                                                height: file.image.height,
                                                fileSize: file.size,
                                                fileFormat: file.name.split(".").pop() as string,
                                                exif: file.image.exif,
                                            }}
                                        />
                                    </RouterTab>
                                )}
                                {showMediaAlternativesTab(file, acceptedMimeTypes) && (
                                    <RouterTab
                                        key="media-alternatives"
                                        label={intl.formatMessage({
                                            id: "dextinity.dam.file.mediaAlternatives.tabTitle",
                                            defaultMessage: "Media alternatives",
                                        })}
                                        path="/media-alternatives"
                                    >
                                        {acceptedMimeTypes.filteredAcceptedMimeTypes.video.includes(file.mimetype) && (
                                            <FieldSet
                                                title={<FormattedMessage id="dextinity.dam.file.captions" defaultMessage="Captions" />}
                                                disablePadding
                                            >
                                                <MediaAlternativesGrid file={file} type="captions" direction="for" />
                                            </FieldSet>
                                        )}
                                        {acceptedMimeTypes.filteredAcceptedMimeTypes.captions.includes(file.mimetype) && (
                                            <FieldSet
                                                title={
                                                    <FormattedMessage
                                                        id="dextinity.dam.file.videosUsingCaptions"
                                                        defaultMessage="Videos using these captions"
                                                    />
                                                }
                                                disablePadding
                                            >
                                                <MediaAlternativesGrid file={file} type="captions" direction="alternative" />
                                            </FieldSet>
                                        )}
                                    </RouterTab>
                                )}
                                <RouterTab
                                    key="duplicates"
                                    label={intl.formatMessage({ id: "dextinity.dam.file.duplicates.tabTitle", defaultMessage: "Duplicates" })}
                                    path="/duplicates"
                                >
                                    <Duplicates fileId={file.id} />
                                </RouterTab>
                                {isAllowed("dependencies") && Object.keys(entityMetaConfig).length > 0 && (
                                    <RouterTab
                                        key="dependents"
                                        label={intl.formatMessage({ id: "dextinity.dam.file.dependents", defaultMessage: "Dependents" })}
                                        path="/dependents"
                                    >
                                        <DependentsList
                                            query={damFileDependentsQuery}
                                            variables={{
                                                id: id,
                                            }}
                                        />
                                    </RouterTab>
                                )}
                            </RouterTabs>
                        </ReactSplit>
                    </MainContent>
                </>
            )}
        </FinalForm>
    );
};

const FullHeightWrapper = styled("div")`
    height: 100%;
`;

const StickyWrapper = styled("div")`
    position: sticky;
    top: 140px;
`;

const StickyScrollWrapper = ({ children }: { children: ReactNode }) => {
    return (
        <div>
            <FullHeightWrapper>
                <StickyWrapper>{children}</StickyWrapper>
            </FullHeightWrapper>
        </div>
    );
};

function showMediaAlternativesTab(file: DamFileDetails, acceptedMimeTypes: ReturnType<typeof useDamAcceptedMimeTypes>) {
    return (
        acceptedMimeTypes.filteredAcceptedMimeTypes.video.includes(file.mimetype) ||
        acceptedMimeTypes.filteredAcceptedMimeTypes.captions.includes(file.mimetype)
    );
}

export default EditFile;
