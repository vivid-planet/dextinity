import { gql } from "@apollo/client";
import { useApolloClient, useQuery } from "@apollo/client/react";
import {
    Alert,
    CrudMoreActionsMenu,
    Field,
    FillSpace,
    FinalForm,
    FinalFormInput,
    FinalFormSaveButton,
    FinalFormSelect,
    Loading,
    MainContent,
    Toolbar,
    ToolbarActions,
    ToolbarBackButton,
    ToolbarTitleItem,
    useStackSwitchApi,
} from "@dextinity/admin";
import { Time } from "@dextinity/admin-icons";
import { Box, MenuItem } from "@mui/material";
import { isFQDN } from "class-validator";
import { deepEqual } from "fast-equals";
import { type JSX, useMemo, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { ActionLogDialog } from "../actionLog/actionLog/actionLogDialog/ActionLogDialog";
import { AiModeFormToolset } from "../aiMode/AiModeFormToolset";
import type { AiModeFormField } from "../aiMode/formTools";
import { createFinalFormBlock } from "../blocks/form/createFinalFormBlock";
import type { BlockInterface, BlockState } from "../blocks/types";
import { ContentScopeIndicator } from "../contentScope/ContentScopeIndicator";
import type { GQLRedirectSourceType, GQLRedirectType } from "../graphql.generated";
import type { GQLRedirectSourceAvailableQuery, GQLRedirectSourceAvailableQueryVariables } from "./RedirectForm.generated";
import { redirectDetailQuery } from "./RedirectForm.gql";
import type {
    GQLCreateRedirectMutation,
    GQLRedirectDetailFragment,
    GQLRedirectDetailQuery,
    GQLRedirectDetailQueryVariables,
} from "./RedirectForm.gql.generated";
import { useRedirectsConfig } from "./redirectsConfig";
import { useSubmitMutation } from "./submitMutation";

export { createRedirectMutation, updateRedirectMutation } from "./RedirectForm.gql";
export type { GQLCreateRedirectMutation, GQLUpdateRedirectMutation } from "./RedirectForm.gql.generated";

interface Props {
    id?: string;
    mode: "edit" | "add";
    linkBlock: BlockInterface;
    scope: Record<string, unknown>;
}

export interface FormValues {
    sourceType: GQLRedirectSourceType;
    source: string;
    target: BlockState<BlockInterface>;
    comment?: string;
    redirectType: GQLRedirectType;
    updatedAt?: string;
}

const useInitialValues = (id: string | undefined, linkBlock: BlockInterface): FormValues | undefined => {
    const { data } = useQuery<GQLRedirectDetailQuery, GQLRedirectDetailQueryVariables>(redirectDetailQuery, {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        variables: { id: id! },
        skip: !id,
    });

    if (id === undefined) {
        return {
            sourceType: "path",
            source: "",
            target: linkBlock.defaultValues(),
            redirectType: "temporary",
        };
    }

    if (!data) {
        return undefined;
    }

    const { redirect } = data;

    return {
        sourceType: redirect.sourceType,
        source: redirect.source,
        target: linkBlock.input2State(redirect.target),
        comment: redirect.comment ?? undefined,
        redirectType: redirect.redirectType,
        updatedAt: redirect.updatedAt,
    };
};

export const RedirectForm = ({ mode, id, linkBlock, scope }: Props): JSX.Element => {
    const intl = useIntl();
    const initialValues = useInitialValues(id, linkBlock);
    const targetInput = useMemo(() => createFinalFormBlock(linkBlock), [linkBlock]);
    const client = useApolloClient();
    const stackSwitchApi = useStackSwitchApi();
    const { enableRedirectType } = useRedirectsConfig();
    const [isActionLogOpen, setIsActionLogOpen] = useState(false);

    const sourceTypeOptions = [
        {
            value: "path",
            label: intl.formatMessage({
                id: "dextinity.pages.redirects.redirect.source.type.path",
                defaultMessage: "Path",
            }),
        },
        {
            value: "domain",
            label: intl.formatMessage({
                id: "dextinity.pages.redirects.redirect.source.type.domain",
                defaultMessage: "Domain",
            }),
        },
    ];

    const redirectTypeOptions: Array<{ value: GQLRedirectType; label: string }> = [
        {
            value: "temporary",
            label: intl.formatMessage({
                id: "dextinity.pages.redirects.redirect.redirectType.temporary",
                defaultMessage: "Standard (Temporary)",
            }),
        },
        {
            value: "permanent",
            label: intl.formatMessage({
                id: "dextinity.pages.redirects.redirect.redirectType.permanent",
                defaultMessage: "Permanent",
            }),
        },
    ];

    const [submit] = useSubmitMutation(mode, id, linkBlock, scope);

    const aiModeFields: AiModeFormField[] = [
        {
            name: "sourceType",
            label: intl.formatMessage({ id: "dextinity.pages.redirects.redirect.source.type", defaultMessage: "Source type" }),
            type: "select",
            options: sourceTypeOptions,
        },
        {
            name: "source",
            label: intl.formatMessage({ id: "dextinity.pages.redirects.redirect.source", defaultMessage: "Source" }),
            description: "A path starting with a slash, e.g. /example-path, or for the source type domain, a domain, e.g. example.com.",
            type: "text",
        },
        {
            name: "target",
            label: intl.formatMessage({ id: "dextinity.pages.redirects.redirect.target", defaultMessage: "Target" }),
            type: "block",
            block: linkBlock,
            // The name the API gives the link block of the redirects, also with custom targets.
            schemaBlockName: "RedirectsLink",
        },
        ...(enableRedirectType
            ? [
                  {
                      name: "redirectType",
                      label: intl.formatMessage({ id: "dextinity.pages.redirects.redirect.redirectType", defaultMessage: "Redirect type" }),
                      description: "Only for the source type path. Use permanent only if the source will never be used again.",
                      type: "select",
                      options: redirectTypeOptions,
                  } satisfies AiModeFormField,
              ]
            : []),
        { name: "comment", label: intl.formatMessage({ id: "dextinity.pages.redirects.redirect.comment", defaultMessage: "Comment" }), type: "text" },
    ];

    if (mode === "edit" && initialValues === undefined) {
        return <Loading behavior="fillPageHeight" />;
    }

    const isRedirectSourceAvailable = async (newRedirectSource: string): Promise<boolean> => {
        if (newRedirectSource === initialValues?.source) {
            return true;
        }

        const { data } = await client.query<GQLRedirectSourceAvailableQuery, GQLRedirectSourceAvailableQueryVariables>({
            query: gql`
                query RedirectSourceAvailable($scope: RedirectScopeInput!, $source: String!) {
                    redirectSourceAvailable(scope: $scope, source: $source)
                }
            `,
            variables: {
                scope,
                source: newRedirectSource,
            },
            fetchPolicy: "network-only",
        });

        if (!data) {
            throw new Error("Failed to check redirect source availability");
        }

        return data.redirectSourceAvailable;
    };

    const validateSource = async (value: string, allValues: GQLRedirectDetailFragment) => {
        if (allValues.sourceType === "path") {
            if (!value.startsWith("/")) {
                return <FormattedMessage id="dextinity.pages.redirects.validate.path.error" defaultMessage="Needs to start with /" />;
            } else if (!/^\/([a-zA-Z0-9-._~/:?=&]|%[0-9a-fA-F]{2})+$/.test(value)) {
                return <FormattedMessage id="dextinity.pages.redirects.validate.path.invalidPathError" defaultMessage="Invalid path" />;
            }

            if (!(await isRedirectSourceAvailable(value))) {
                return (
                    <FormattedMessage
                        id="dextinity.redirects.form.validation.sourceTaken"
                        defaultMessage="Source {source} is not available"
                        values={{ source: value }}
                    />
                );
            }
        } else {
            return validateDomain(value);
        }
    };

    const validateDomain = (value: string) => {
        if (!isFQDN(value)) {
            return intl.formatMessage({
                id: "dextinity.pages.redirects.validate.domain.error",
                defaultMessage: "Needs to be a valid domain (e.g. example.com)",
            });
        }
    };

    const handleSaveClick = async (values: FormValues) => {
        const response = await submit(values);
        if (response.data && "createRedirect" in response.data) {
            setTimeout(() => {
                stackSwitchApi.activatePage("edit", (response.data as GQLCreateRedirectMutation).createRedirect.id);
            });
        }
    };

    return (
        <FinalForm
            mode={mode}
            onSubmit={handleSaveClick}
            initialValues={initialValues}
            renderButtons={() => null}
            onAfterSubmit={(values, form) => {
                form.reset(values);
            }}
            initialValuesEqual={deepEqual}
        >
            {({ values, pristine, hasValidationErrors, submitting, handleSubmit, validating }) => (
                <>
                    <AiModeFormToolset entityName="redirect" entityLabel="redirect" id={id} fields={aiModeFields} />
                    <Toolbar scopeIndicator={<ContentScopeIndicator scope={scope} />}>
                        <ToolbarBackButton />
                        <ToolbarTitleItem>
                            {values.source ? (
                                values.source
                            ) : (
                                <FormattedMessage id="dextinity.redirects.defaultTitle" defaultMessage="Redirect Detail" />
                            )}
                        </ToolbarTitleItem>
                        <FillSpace />
                        <ToolbarActions>
                            {mode === "edit" && id && (
                                <>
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
                                        entity="Redirect"
                                        entityId={id}
                                        name={values.source}
                                        scope={scope}
                                        open={isActionLogOpen}
                                        onClose={() => setIsActionLogOpen(false)}
                                    />
                                </>
                            )}
                            <FinalFormSaveButton />
                        </ToolbarActions>
                    </Toolbar>
                    <MainContent>
                        <Field
                            label={intl.formatMessage({
                                id: "dextinity.pages.redirects.redirect.source.type",
                                defaultMessage: "Source type",
                            })}
                            name="sourceType"
                            required
                            fullWidth
                        >
                            {(props) => (
                                <FinalFormSelect {...props} fullWidth>
                                    {sourceTypeOptions.map((option) => (
                                        <MenuItem value={option.value} key={option.value}>
                                            {option.label}
                                        </MenuItem>
                                    ))}
                                </FinalFormSelect>
                            )}
                        </Field>
                        {values.sourceType === "domain" && (
                            <Box sx={{ marginBottom: 4 }}>
                                <Alert severity="warning">
                                    <FormattedMessage
                                        id="dextinity.pages.redirects.redirect.source.type.domain.warning"
                                        defaultMessage="This only works if the domain is configured correctly."
                                    />
                                </Alert>
                            </Box>
                        )}
                        <Field
                            label={intl.formatMessage({ id: "dextinity.pages.redirects.redirect.source", defaultMessage: "Source" })}
                            name="source"
                            required
                            component={FinalFormInput}
                            // @TODO: FIX ts-type here: https://github.com/vivid-planet/dextinity/blob/main/packages/admin/admin/src/form/Field.tsx
                            // type object doesnt work with "strict"
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            validate={validateSource as any}
                            fullWidth
                            placeholder={values.sourceType === "domain" ? "example.com" : "/example-path"}
                            disableContentTranslation
                        />
                        <Field
                            name="target"
                            label={intl.formatMessage({
                                id: "dextinity.pages.redirects.redirect.target",
                                defaultMessage: "Target",
                            })}
                            required
                            fullWidth
                            component={targetInput}
                        />
                        {enableRedirectType && values.sourceType === "path" && (
                            <>
                                <Field
                                    label={intl.formatMessage({
                                        id: "dextinity.pages.redirects.redirect.redirectType",
                                        defaultMessage: "Redirect type",
                                    })}
                                    name="redirectType"
                                    required
                                    fullWidth
                                >
                                    {(props) => (
                                        <FinalFormSelect {...props} fullWidth>
                                            {redirectTypeOptions.map((option) => (
                                                <MenuItem value={option.value} key={option.value}>
                                                    {option.label}
                                                </MenuItem>
                                            ))}
                                        </FinalFormSelect>
                                    )}
                                </Field>
                                {values.redirectType === "permanent" && (
                                    <Box sx={{ marginBottom: 4 }}>
                                        <Alert severity="warning">
                                            <FormattedMessage
                                                id="dextinity.pages.redirects.redirect.redirectType.permanent.warning"
                                                defaultMessage="Browsers, search engines and CDNs cache permanent redirects for a long time. Changing or removing this redirect later may not take effect for visitors who have already been redirected. Only use a permanent redirect if the source will never be used again, otherwise use the standard redirect."
                                            />
                                        </Alert>
                                    </Box>
                                )}
                            </>
                        )}
                        <Field
                            label={intl.formatMessage({ id: "dextinity.pages.redirects.redirect.comment", defaultMessage: "Comment" })}
                            name="comment"
                            component={FinalFormInput}
                            fullWidth
                        />
                    </MainContent>
                </>
            )}
        </FinalForm>
    );
};
