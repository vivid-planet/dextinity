import { skipToken, useApolloClient, useQuery } from "@apollo/client/react";
import {
    Field,
    FieldSet,
    filterByFragment,
    FinalForm,
    FinalFormInput,
    type FinalFormSubmitEvent,
    Loading,
    messages,
    SwitchField,
    TextField,
    type TipTapRichTextContent,
    TipTapRichTextEditorField,
    type TipTapRichTextEditorLink,
    type TipTapRichTextEditorOptions,
    useFormApiRef,
    useStackSwitchApi,
} from "@dextinity/admin";
import { type AiModeFormField, AiModeFormToolset, queryUpdatedAt, resolveHasSaveConflict, useFormSaveConflict } from "@dextinity/cms-admin";
import { Collapse, Divider, TextField as MuiTextField } from "@mui/material";
import { createTipTapRichTextHtmlConverter, type UrlLinkData } from "@src/common/tipTapRichText/htmlConversion";
import { createTipTapRichTextMarkdownConverter } from "@src/common/tipTapRichText/markdownConversion";
import { deepEqual } from "fast-equals";
import type { FormApi } from "final-form";
import { useMemo } from "react";
import { FormattedMessage, type IntlShape, useIntl } from "react-intl";

import { createManufacturerMutation, manufacturerFormFragment, manufacturerQuery, updateManufacturerMutation } from "./ManufacturerForm.gql";
import type {
    GQLCreateManufacturerMutation,
    GQLCreateManufacturerMutationVariables,
    GQLManufacturerFormDetailsFragment,
    GQLManufacturerQuery,
    GQLManufacturerQueryVariables,
    GQLUpdateManufacturerMutation,
    GQLUpdateManufacturerMutationVariables,
} from "./ManufacturerForm.gql.generated";

type FormValues = Omit<GQLManufacturerFormDetailsFragment, "address" | "addressAsEmbeddable" | "descriptionAsMarkdown" | "descriptionAsHtml"> & {
    useAlternativeAddress: boolean;
    descriptionAsMarkdown: TipTapRichTextContent | null;
    descriptionAsHtml: TipTapRichTextContent | null;
    address:
        | (Omit<NonNullable<GQLManufacturerFormDetailsFragment["address"]>, "streetNumber" | "alternativeAddress"> & {
              streetNumber: string | null;
              alternativeAddress:
                  | (Omit<NonNullable<NonNullable<GQLManufacturerFormDetailsFragment["address"]>["alternativeAddress"]>, "streetNumber"> & {
                        streetNumber: string | null;
                    })
                  | null;
          })
        | null;
    addressAsEmbeddable: Omit<NonNullable<GQLManufacturerFormDetailsFragment["addressAsEmbeddable"]>, "streetNumber" | "alternativeAddress"> & {
        streetNumber: string | null;
        alternativeAddress: Omit<
            NonNullable<NonNullable<GQLManufacturerFormDetailsFragment["addressAsEmbeddable"]>["alternativeAddress"]>,
            "streetNumber"
        > & {
            streetNumber: string | null;
        };
    };
};

const descriptionOptions: TipTapRichTextEditorOptions = {
    textBlocks: [{ name: "paragraph", tag: "p", label: <FormattedMessage id="manufacturer.description.paragraph" defaultMessage="Paragraph" /> }],
};

const urlLink: TipTapRichTextEditorLink<UrlLinkData> = {
    createInitialData: () => ({ url: "" }),
    Form: ({ data, onChange }) => (
        <MuiTextField
            fullWidth
            type="url"
            label={<FormattedMessage id="manufacturer.description.link.url" defaultMessage="URL" />}
            value={data.url}
            onChange={(event) => onChange({ url: event.target.value })}
        />
    ),
};

const descriptionAsMarkdownOptions: TipTapRichTextEditorOptions = {
    textBlocks: [
        { name: "paragraph", tag: "p", label: <FormattedMessage id="manufacturer.description.paragraph" defaultMessage="Paragraph" /> },
        { name: "heading-2", tag: "h2", label: <FormattedMessage id="manufacturer.description.heading2" defaultMessage="Heading 2" /> },
        { name: "heading-3", tag: "h3", label: <FormattedMessage id="manufacturer.description.heading3" defaultMessage="Heading 3" /> },
    ],
    strike: false,
    sub: false,
    sup: false,
    link: urlLink,
};
const markdownConverter = createTipTapRichTextMarkdownConverter(descriptionAsMarkdownOptions);

const descriptionAsHtmlOptions: TipTapRichTextEditorOptions = {
    ...descriptionAsMarkdownOptions,
    underline: true,
    strike: true,
    sub: true,
    sup: true,
    textAlign: true,
};
const htmlConverter = createTipTapRichTextHtmlConverter(descriptionAsHtmlOptions);

interface FormProps {
    id?: string;
}

const streetNumberDescription = "A whole number, as text.";

function getAddressFields({ prefix, groupLabel, intl }: { prefix: string; groupLabel?: string; intl: IntlShape }): AiModeFormField[] {
    const label = (text: string) => (groupLabel ? `${groupLabel}: ${text}` : text);
    return [
        {
            name: `${prefix}.street`,
            label: label(intl.formatMessage({ id: "manufacturer.address.street", defaultMessage: "Address Street" })),
            type: "text",
        },
        {
            name: `${prefix}.streetNumber`,
            label: label(intl.formatMessage({ id: "manufacturer.address.streetNumber", defaultMessage: "Address Street Number" })),
            description: streetNumberDescription,
            type: "text",
        },
        { name: `${prefix}.zip`, label: label(intl.formatMessage({ id: "manufacturer.address.zip", defaultMessage: "Address Zip" })), type: "text" },
        {
            name: `${prefix}.country`,
            label: label(intl.formatMessage({ id: "manufacturer.address.country", defaultMessage: "Address Country" })),
            type: "text",
        },
        {
            name: `${prefix}.alternativeAddress.street`,
            label: label(intl.formatMessage({ id: "manufacturer.address.alternativeAddress.street", defaultMessage: "Alt-Address Street" })),
            type: "text",
        },
        {
            name: `${prefix}.alternativeAddress.streetNumber`,
            label: label(
                intl.formatMessage({ id: "manufacturer.address.alternativeAddress.streetNumber", defaultMessage: "Alt-Address Street Number" }),
            ),
            description: streetNumberDescription,
            type: "text",
        },
        {
            name: `${prefix}.alternativeAddress.zip`,
            label: label(intl.formatMessage({ id: "manufacturer.address.alternativeAddress.zip", defaultMessage: "Alt-Address Zip" })),
            type: "text",
        },
        {
            name: `${prefix}.alternativeAddress.country`,
            label: label(intl.formatMessage({ id: "manufacturer.address.alternativeAddress.country", defaultMessage: "Alt-Address Country" })),
            type: "text",
        },
    ];
}

export function ManufacturerForm({ id }: FormProps) {
    const intl = useIntl();
    const client = useApolloClient();
    const mode = id ? "edit" : "add";
    const formApiRef = useFormApiRef<FormValues>();
    const stackSwitchApi = useStackSwitchApi();

    const { data, error, loading, refetch } = useQuery<GQLManufacturerQuery, GQLManufacturerQueryVariables>(
        manufacturerQuery,
        id ? { variables: { id }, notifyOnNetworkStatusChange: false } : skipToken,
    );

    const initialValues = useMemo<Partial<FormValues>>(() => {
        const filteredData = data ? filterByFragment<GQLManufacturerFormDetailsFragment>(manufacturerFormFragment, data.manufacturer) : undefined;
        if (!filteredData) {
            return {};
        }
        return {
            ...filteredData,
            descriptionAsMarkdown: filteredData.descriptionAsMarkdown ? markdownConverter.fromMarkdown(filteredData.descriptionAsMarkdown) : null,
            descriptionAsHtml: filteredData.descriptionAsHtml ? htmlConverter.fromHtml(filteredData.descriptionAsHtml) : null,
            useAlternativeAddress: !!filteredData.address?.alternativeAddress,
            address: filteredData.address
                ? {
                      ...filteredData.address,
                      streetNumber: filteredData.address.streetNumber ? String(filteredData.address.streetNumber) : null,
                      alternativeAddress: filteredData.address.alternativeAddress
                          ? {
                                ...filteredData.address.alternativeAddress,
                                streetNumber: filteredData.address.alternativeAddress.streetNumber
                                    ? String(filteredData.address.alternativeAddress.streetNumber)
                                    : null,
                            }
                          : undefined,
                  }
                : undefined,
            addressAsEmbeddable: {
                ...filteredData.addressAsEmbeddable,
                streetNumber: filteredData.addressAsEmbeddable.streetNumber ? String(filteredData.addressAsEmbeddable.streetNumber) : null,
                alternativeAddress: {
                    ...filteredData.addressAsEmbeddable.alternativeAddress,
                    streetNumber: filteredData.addressAsEmbeddable.alternativeAddress.streetNumber
                        ? String(filteredData.addressAsEmbeddable.alternativeAddress.streetNumber)
                        : null,
                },
            },
        };
    }, [data]);

    const saveConflict = useFormSaveConflict({
        checkConflict: async () => {
            const updatedAt = await queryUpdatedAt(client, "manufacturer", id);
            return resolveHasSaveConflict(data?.manufacturer.updatedAt, updatedAt);
        },
        formApiRef,
        loadLatestVersion: async () => {
            await refetch();
        },
    });

    const handleSubmit = async ({ useAlternativeAddress, ...formValues }: FormValues, form: FormApi<FormValues>, event: FinalFormSubmitEvent) => {
        if (await saveConflict.checkForConflicts()) {
            throw new Error("Conflicts detected");
        }
        const output = {
            ...formValues,
            descriptionAsMarkdown: formValues.descriptionAsMarkdown ? markdownConverter.toMarkdown(formValues.descriptionAsMarkdown) : null,
            descriptionAsHtml: formValues.descriptionAsHtml ? htmlConverter.toHtml(formValues.descriptionAsHtml) : null,
            address: formValues.address
                ? {
                      ...formValues.address,
                      streetNumber: formValues.address?.streetNumber ? parseInt(formValues.address.streetNumber) : null,
                      alternativeAddress:
                          useAlternativeAddress && formValues.address?.alternativeAddress
                              ? {
                                    ...formValues.address.alternativeAddress,
                                    streetNumber: formValues.address?.alternativeAddress.streetNumber
                                        ? parseInt(formValues.address.alternativeAddress.streetNumber)
                                        : null,
                                }
                              : undefined,
                  }
                : undefined,
            addressAsEmbeddable: {
                ...formValues.addressAsEmbeddable,
                streetNumber: formValues.addressAsEmbeddable?.streetNumber ? parseInt(formValues.addressAsEmbeddable.streetNumber) : null,
                alternativeAddress: {
                    ...formValues.addressAsEmbeddable.alternativeAddress,
                    streetNumber: formValues.addressAsEmbeddable?.alternativeAddress.streetNumber
                        ? parseInt(formValues.addressAsEmbeddable.alternativeAddress.streetNumber)
                        : null,
                },
            },
        };
        if (mode === "edit") {
            if (!id) {
                throw new Error();
            }
            await client.mutate<GQLUpdateManufacturerMutation, GQLUpdateManufacturerMutationVariables>({
                mutation: updateManufacturerMutation,
                variables: { id, input: output },
            });
        } else {
            const { data: mutationResponse } = await client.mutate<GQLCreateManufacturerMutation, GQLCreateManufacturerMutationVariables>({
                mutation: createManufacturerMutation,
                variables: { input: output },
            });
            if (!event.navigatingBack) {
                const id = mutationResponse?.createManufacturer.id;
                if (id) {
                    setTimeout(() => {
                        stackSwitchApi.activatePage(`edit`, id);
                    });
                }
            }
        }
    };

    if (error) {
        throw error;
    }

    if (loading) {
        return <Loading behavior="fillPageHeight" />;
    }

    return (
        <FinalForm<FormValues>
            apiRef={formApiRef}
            onSubmit={handleSubmit}
            mode={mode}
            initialValues={initialValues}
            initialValuesEqual={deepEqual} //required to compare block data correctly
            subscription={{}}
        >
            <>
                {saveConflict.dialogs}
                <AiModeFormToolset
                    entityName="manufacturer"
                    entityLabel="manufacturer"
                    id={id}
                    fields={[
                        { name: "name", label: intl.formatMessage({ id: "manufacturer.name", defaultMessage: "Name" }), type: "text" },
                        ...getAddressFields({ prefix: "address", intl }),
                        {
                            name: "useAlternativeAddress",
                            label: intl.formatMessage({
                                id: "manufacturer.address.useAlternativeAddress",
                                defaultMessage: "Use alternative address",
                            }),
                            description: "The alternative address of the address is shown in the form only when this is true.",
                            type: "boolean",
                        },
                        ...getAddressFields({
                            prefix: "addressAsEmbeddable",
                            groupLabel: intl.formatMessage({ id: "manufacturer.addressAsEmbeddable.title", defaultMessage: "Address as embeddable" }),
                            intl,
                        }),
                    ]}
                />
                <>
                    <FieldSet>
                        <TextField required fullWidth name="name" label={<FormattedMessage id="manufacturer.name" defaultMessage="Name" />} />
                        <TipTapRichTextEditorField
                            fullWidth
                            name="description"
                            label={<FormattedMessage id="manufacturer.description" defaultMessage="Description" />}
                            options={descriptionOptions}
                        />
                        <TipTapRichTextEditorField
                            fullWidth
                            name="descriptionAsMarkdown"
                            label={<FormattedMessage id="manufacturer.descriptionAsMarkdown" defaultMessage="Description (stored as Markdown)" />}
                            options={descriptionAsMarkdownOptions}
                        />
                        <TipTapRichTextEditorField
                            fullWidth
                            name="descriptionAsHtml"
                            label={<FormattedMessage id="manufacturer.descriptionAsHtml" defaultMessage="Description (stored as HTML)" />}
                            options={descriptionAsHtmlOptions}
                        />
                    </FieldSet>
                    <FieldSet
                        title={<FormattedMessage id="manufacturer.address" defaultMessage="Address" />}
                        supportText={<FormattedMessage id="manufacturer.address.supportText" defaultMessage="The main address" />}
                        collapsible={true}
                        initiallyExpanded={true}
                    >
                        <TextField
                            required
                            fullWidth
                            name="address.street"
                            label={<FormattedMessage id="manufacturer.address.street" defaultMessage="Address Street" />}
                        />
                        <Field
                            fullWidth
                            name="address.streetNumber"
                            component={FinalFormInput}
                            type="number"
                            label={<FormattedMessage id="manufacturer.address.streetNumber" defaultMessage="Address Street Number" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="address.zip"
                            label={<FormattedMessage id="manufacturer.address.zip" defaultMessage="Address Zip" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="address.country"
                            label={<FormattedMessage id="manufacturer.address.country" defaultMessage="Address Country" />}
                        />
                        <Divider sx={{ marginBottom: 5 }} />
                        <SwitchField
                            fullWidth
                            name="useAlternativeAddress"
                            fieldLabel={<FormattedMessage id="manufacturer.address.useAlternativeAddress" defaultMessage="Use alternative address" />}
                            label={(checked) => (checked ? <FormattedMessage {...messages.yes} /> : <FormattedMessage {...messages.no} />)}
                        />
                        <Field name="useAlternativeAddress" subscription={{ value: true }}>
                            {({ input: { value } }) => (
                                <Collapse in={value}>
                                    <>
                                        <TextField
                                            required
                                            fullWidth
                                            name="address.alternativeAddress.street"
                                            label={
                                                <FormattedMessage
                                                    id="manufacturer.address.alternativeAddress.street"
                                                    defaultMessage="Alt-Address Street"
                                                />
                                            }
                                        />
                                        <Field
                                            fullWidth
                                            name="address.alternativeAddress.streetNumber"
                                            component={FinalFormInput}
                                            type="number"
                                            label={
                                                <FormattedMessage
                                                    id="manufacturer.address.alternativeAddress.streetNumber"
                                                    defaultMessage="Alt-Address Street Number"
                                                />
                                            }
                                        />
                                        <TextField
                                            required
                                            fullWidth
                                            name="address.alternativeAddress.zip"
                                            label={
                                                <FormattedMessage id="manufacturer.address.alternativeAddress.zip" defaultMessage="Alt-Address Zip" />
                                            }
                                        />
                                        <TextField
                                            required
                                            fullWidth
                                            name="address.alternativeAddress.country"
                                            label={
                                                <FormattedMessage
                                                    id="manufacturer.address.alternativeAddress.country"
                                                    defaultMessage="Alt-Address Country"
                                                />
                                            }
                                        />
                                    </>
                                </Collapse>
                            )}
                        </Field>
                    </FieldSet>
                    <FieldSet
                        collapsible={false}
                        title={<FormattedMessage id="manufacturer.addressAsEmbeddable.title" defaultMessage="Address as embeddable" />}
                    >
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.street"
                            label={<FormattedMessage id="manufacturer.address.street" defaultMessage="Address Street" />}
                        />
                        <Field
                            fullWidth
                            name="addressAsEmbeddable.streetNumber"
                            component={FinalFormInput}
                            type="number"
                            label={<FormattedMessage id="manufacturer.address.streetNumber" defaultMessage="Address Street Number" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.zip"
                            label={<FormattedMessage id="manufacturer.address.zip" defaultMessage="Address Zip" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.country"
                            label={<FormattedMessage id="manufacturer.address.country" defaultMessage="Address Country" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.alternativeAddress.street"
                            label={<FormattedMessage id="manufacturer.address.alternativeAddress.street" defaultMessage="Alt-Address Street" />}
                        />
                        <Field
                            fullWidth
                            name="addressAsEmbeddable.alternativeAddress.streetNumber"
                            component={FinalFormInput}
                            type="number"
                            label={
                                <FormattedMessage
                                    id="manufacturer.address.alternativeAddress.streetNumber"
                                    defaultMessage="Alt-Address Street Number"
                                />
                            }
                        />
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.alternativeAddress.zip"
                            label={<FormattedMessage id="manufacturer.address.alternativeAddress.zip" defaultMessage="Alt-Address Zip" />}
                        />
                        <TextField
                            required
                            fullWidth
                            name="addressAsEmbeddable.alternativeAddress.country"
                            label={<FormattedMessage id="manufacturer.address.alternativeAddress.country" defaultMessage="Alt-Address Country" />}
                        />
                    </FieldSet>
                </>
            </>
        </FinalForm>
    );
}
