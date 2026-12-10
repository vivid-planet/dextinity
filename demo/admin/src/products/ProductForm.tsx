import { gql } from "@apollo/client";
import { skipToken, useApolloClient, useQuery } from "@apollo/client/react";
import {
    AsyncSelectField,
    CheckboxField,
    DatePickerField,
    DateTimePickerField,
    Field,
    filterByFragment,
    FinalForm,
    FinalFormRangeInput,
    type FinalFormSubmitEvent,
    Loading,
    OnChangeField,
    SelectField,
    TextAreaField,
    TextField,
    useFormApiRef,
} from "@dextinity/admin";
import {
    AiModeFormToolset,
    type BlockState,
    createFinalFormBlock,
    DamImageBlock,
    FileField,
    FileUploadField,
    type GQLDamFileFieldFileFragment,
    type GQLFinalFormFileUploadFragment,
    queryUpdatedAt,
    resolveHasSaveConflict,
    useFormSaveConflict,
} from "@dextinity/cms-admin";
import { InputAdornment, MenuItem } from "@mui/material";
import type { GQLProductMutationErrorCode, GQLProductType } from "@src/graphql.generated";
import type {
    GQLManufacturerCountriesQuery,
    GQLManufacturerCountriesQueryVariables,
    GQLManufacturersQuery,
    GQLManufacturersQueryVariables,
} from "@src/products/ProductForm.generated";
import { deepEqual } from "fast-equals";
import { FORM_ERROR, type FormApi } from "final-form";
import { type ReactNode, useMemo } from "react";
import { FormattedMessage, useIntl } from "react-intl";

import { FutureProductNotice } from "./helpers/FutureProductNotice";
import type {
    GQLProductCategoriesSelectQuery,
    GQLProductCategoriesSelectQueryVariables,
    GQLProductTagsSelectQuery,
    GQLProductTagsSelectQueryVariables,
} from "./ProductForm.generated";
import { createProductMutation, productFormFragment, productQuery, updateProductMutation } from "./ProductForm.gql";
import type {
    GQLCreateProductMutation,
    GQLCreateProductMutationVariables,
    GQLProductFormFragment,
    GQLProductQuery,
    GQLProductQueryVariables,
    GQLUpdateProductMutation,
    GQLUpdateProductMutationVariables,
} from "./ProductForm.gql.generated";

interface FormProps {
    id?: string;
    width?: number;
    onCreate?: (id: string) => void;
}

const rootBlocks = {
    image: DamImageBlock,
};

// Set types for FinalFormFileUpload manually, as they cannot be generated from the fragment in `@dextinity/cms-admin`
type ProductFormFragment = Omit<GQLProductFormFragment, "priceList" | "datasheets" | "relatedImages"> & {
    priceList: GQLFinalFormFileUploadFragment | null;
    datasheets: Array<GQLFinalFormFileUploadFragment>;
    relatedImages: Array<GQLDamFileFieldFileFragment>;
};

type FormValues = Omit<ProductFormFragment, "image" | "lastCheckedAt"> & {
    image: BlockState<typeof rootBlocks.image>;
    manufacturerCountry?: { id: string; label: string };
    lastCheckedAt?: Date | null;
};

// TODO should we use a deep partial here?
type InitialFormValues = Omit<Partial<FormValues>, "dimensions"> & {
    dimensions?: { width?: number; height?: number; depth?: number } | null;
};

const submissionErrorMessages: { [K in GQLProductMutationErrorCode]: ReactNode } = {
    titleTooShort: (
        <FormattedMessage
            id="product.form.error.titleTooShort"
            defaultMessage="Title must be at least 3 characters long when creating a product, except for foo"
        />
    ),
};

export function ProductForm({ id, width, onCreate }: FormProps) {
    const client = useApolloClient();
    const intl = useIntl();
    const mode = id ? "edit" : "add";
    const formApiRef = useFormApiRef<FormValues, InitialFormValues>();

    const { data, error, loading, refetch } = useQuery<GQLProductQuery, GQLProductQueryVariables>(
        productQuery,
        id ? { variables: { id }, notifyOnNetworkStatusChange: false } : skipToken,
    );

    const initialValues = useMemo<InitialFormValues>(() => {
        const filteredData = data ? filterByFragment<ProductFormFragment>(productFormFragment, data.product) : undefined;
        if (!filteredData) {
            return {
                image: rootBlocks.image.defaultValues(),
                inStock: false,
                additionalTypes: [],
                tags: [],
                relatedImages: [],
                dimensions: width !== undefined ? { width } : undefined,
            };
        }
        return {
            ...filteredData,
            image: rootBlocks.image.input2State(filteredData.image),
            manufacturerCountry: filteredData.manufacturer
                ? {
                      id: filteredData.manufacturer?.addressAsEmbeddable.country,
                      label: filteredData.manufacturer?.addressAsEmbeddable.country,
                  }
                : undefined,
            lastCheckedAt: filteredData.lastCheckedAt ? new Date(filteredData.lastCheckedAt) : null,
        };
    }, [data, width]);

    const saveConflict = useFormSaveConflict({
        checkConflict: async () => {
            const updatedAt = await queryUpdatedAt(client, "product", id);
            return resolveHasSaveConflict(data?.product.updatedAt, updatedAt);
        },
        formApiRef,
        loadLatestVersion: async () => {
            await refetch();
        },
    });

    const handleSubmit = async (
        { manufacturerCountry, ...formValues }: FormValues,
        form: FormApi<FormValues, InitialFormValues>,
        event: FinalFormSubmitEvent,
    ) => {
        if (await saveConflict.checkForConflicts()) {
            throw new Error("Conflicts detected");
        }

        const output = {
            ...formValues,
            description: formValues.description ?? null,
            image: rootBlocks.image.state2Output(formValues.image),
            type: formValues.type as GQLProductType,
            category: formValues.category ? formValues.category.id : null,
            tags: formValues.tags.map((i) => i.id),
            articleNumbers: [],
            discounts: [],
            statistics: { views: 0 },
            priceList: formValues.priceList ? formValues.priceList.id : null,
            datasheets: formValues.datasheets?.map(({ id }) => id),
            relatedImages: formValues.relatedImages?.map(({ id }) => id) ?? [],
            manufacturer: formValues.manufacturer?.id,
            lastCheckedAt: formValues.lastCheckedAt ? formValues.lastCheckedAt.toISOString() : null,
        };

        if (mode === "edit") {
            if (!id) {
                throw new Error();
            }
            await client.mutate<GQLUpdateProductMutation, GQLUpdateProductMutationVariables>({
                mutation: updateProductMutation,
                variables: { id, input: output },
            });
        } else {
            const { data: mutationResponse } = await client.mutate<GQLCreateProductMutation, GQLCreateProductMutationVariables>({
                mutation: createProductMutation,
                variables: { input: output },
            });
            if (mutationResponse?.createProduct.errors.length) {
                return mutationResponse.createProduct.errors.reduce(
                    (submissionErrors, error) => {
                        const errorMessage = submissionErrorMessages[error.code];
                        if (error.field) {
                            submissionErrors[error.field] = errorMessage;
                        } else {
                            submissionErrors[FORM_ERROR] = errorMessage;
                        }
                        return submissionErrors;
                    },
                    {} as Record<string, ReactNode>,
                );
            }
            const id = mutationResponse?.createProduct.product?.id;
            if (id) {
                setTimeout(() => {
                    onCreate?.(id);
                });
            }
        }
    };

    const loadManufacturerCountries = async () => {
        const { data } = await client.query<GQLManufacturerCountriesQuery, GQLManufacturerCountriesQueryVariables>({
            query: gql`
                query ManufacturerCountries {
                    manufacturerCountries {
                        nodes {
                            id
                            label
                        }
                    }
                }
            `,
        });

        return data?.manufacturerCountries.nodes ?? [];
    };

    const loadManufacturers = async (values: Partial<FormValues>) => {
        const { data } = await client.query<GQLManufacturersQuery, GQLManufacturersQueryVariables>({
            query: gql`
                query Manufacturers($filter: ManufacturerFilter) {
                    manufacturers(filter: $filter) {
                        nodes {
                            id
                            name
                        }
                    }
                }
            `,
            variables: {
                filter: {
                    addressAsEmbeddable_country: {
                        equal: values.manufacturerCountry?.id,
                    },
                },
            },
        });

        return data?.manufacturers.nodes ?? [];
    };

    const loadProductCategories = async () => {
        const { data } = await client.query<GQLProductCategoriesSelectQuery, GQLProductCategoriesSelectQueryVariables>({
            query: gql`
                query ProductCategoriesSelect {
                    productCategories {
                        nodes {
                            id
                            title
                        }
                    }
                }
            `,
        });

        return data?.productCategories.nodes ?? [];
    };

    const loadProductTags = async () => {
        const { data } = await client.query<GQLProductTagsSelectQuery, GQLProductTagsSelectQueryVariables>({
            query: gql`
                query ProductTagsSelect {
                    productTags {
                        nodes {
                            id
                            title
                        }
                    }
                }
            `,
        });

        return data?.productTags.nodes ?? [];
    };

    if (error) {
        throw error;
    }

    if (loading) {
        return <Loading behavior="fillPageHeight" />;
    }

    return (
        <FinalForm<FormValues, InitialFormValues>
            apiRef={formApiRef}
            onSubmit={handleSubmit}
            mode={mode}
            initialValues={initialValues}
            initialValuesEqual={deepEqual} //required to compare block data correctly
            subscription={{ values: true }} // values required because disable and loadOptions of manufacturer-select depends on values
        >
            {({ values, form }) => (
                <>
                    {saveConflict.dialogs}
                    {/* The file uploads, the DAM files, the price range and the date-time field are left out, because the agent can't fill them in usefully. */}
                    <AiModeFormToolset
                        entityName="product"
                        entityLabel="product"
                        id={id}
                        fields={[
                            { name: "title", label: intl.formatMessage({ id: "product.title", defaultMessage: "Title" }), type: "text" },
                            { name: "slug", label: intl.formatMessage({ id: "product.slug", defaultMessage: "Slug" }), type: "text" },
                            {
                                name: "description",
                                label: intl.formatMessage({ id: "product.description", defaultMessage: "Description" }),
                                type: "text",
                            },
                            {
                                name: "availableSince",
                                label: intl.formatMessage({ id: "product.availableSince", defaultMessage: "Available Since" }),
                                type: "date",
                            },
                            {
                                name: "manufacturerCountry",
                                label: intl.formatMessage({ id: "product.manufacturerCountry", defaultMessage: "Manufacturer Country" }),
                                description:
                                    "Changing it clears the manufacturer, also one set in the same call, so set the manufacturer in a call of its own afterwards.",
                                type: "reference",
                                loadOptions: loadManufacturerCountries,
                                getOptionLabel: (option) => String(option.label),
                            },
                            {
                                name: "manufacturer",
                                label: intl.formatMessage({ id: "product.manufacturer", defaultMessage: "Manufacturer" }),
                                description:
                                    "Only the manufacturers of the manufacturer country can be selected. To change both, set the country first, in a call of its own.",
                                type: "reference",
                                loadOptions: (formValues) => loadManufacturers(formValues as Partial<FormValues>),
                                getOptionLabel: (option) => String(option.name),
                            },
                            {
                                name: "type",
                                label: intl.formatMessage({ id: "product.type", defaultMessage: "Type" }),
                                type: "select",
                                options: [
                                    { value: "cap", label: intl.formatMessage({ id: "product.type.cap", defaultMessage: "Cap" }) },
                                    { value: "shirt", label: intl.formatMessage({ id: "product.type.shirt", defaultMessage: "Shirt" }) },
                                    { value: "tie", label: intl.formatMessage({ id: "product.type.tie", defaultMessage: "Tie" }) },
                                ],
                            },
                            {
                                name: "additionalTypes",
                                label: intl.formatMessage({ id: "product.additionalTypes", defaultMessage: "Additional Types" }),
                                type: "multiSelect",
                                options: [
                                    { value: "cap", label: intl.formatMessage({ id: "product.type.cap", defaultMessage: "Cap" }) },
                                    { value: "shirt", label: intl.formatMessage({ id: "product.type.shirt", defaultMessage: "Shirt" }) },
                                    { value: "tie", label: intl.formatMessage({ id: "product.type.tie", defaultMessage: "Tie" }) },
                                ],
                            },
                            {
                                name: "category",
                                label: intl.formatMessage({ id: "product.category", defaultMessage: "Category" }),
                                type: "reference",
                                loadOptions: loadProductCategories,
                                getOptionLabel: (option) => String(option.title),
                            },
                            {
                                name: "tags",
                                label: intl.formatMessage({ id: "product.tags", defaultMessage: "Tags" }),
                                type: "reference",
                                multiple: true,
                                loadOptions: loadProductTags,
                                getOptionLabel: (option) => String(option.title),
                            },
                            { name: "inStock", label: intl.formatMessage({ id: "product.inStock", defaultMessage: "In stock" }), type: "boolean" },
                            {
                                name: "image",
                                label: intl.formatMessage({ id: "product.image", defaultMessage: "Image" }),
                                type: "block",
                                block: rootBlocks.image,
                                schemaBlockName: "DamImage",
                            },
                        ]}
                    />
                    <TextField required fullWidth name="title" label={<FormattedMessage id="product.title" defaultMessage="Title" />} />
                    <TextField required fullWidth name="slug" label={<FormattedMessage id="product.slug" defaultMessage="Slug" />} />

                    <Field
                        name="priceRange"
                        label={<FormattedMessage id="product.priceRange" defaultMessage="Price range" />}
                        fullWidth
                        component={FinalFormRangeInput}
                        min={5}
                        max={100}
                        startAdornment={<InputAdornment position="start">€</InputAdornment>}
                        disableSlider
                    />
                    <TextAreaField fullWidth name="description" label={<FormattedMessage id="product.description" defaultMessage="Description" />} />
                    <DatePickerField
                        required
                        fullWidth
                        name="availableSince"
                        label={<FormattedMessage id="product.availableSince" defaultMessage="Available Since" />}
                    />
                    <FutureProductNotice />
                    <AsyncSelectField
                        name="manufacturerCountry"
                        loadOptions={loadManufacturerCountries}
                        getOptionLabel={(option) => option.label}
                        label={<FormattedMessage id="product.manufacturerCountry" defaultMessage="Manufacturer Country" />}
                        fullWidth
                    />
                    <AsyncSelectField
                        name="manufacturer"
                        loadOptions={() => loadManufacturers(values)}
                        getOptionLabel={(option) => option.name}
                        label={<FormattedMessage id="product.manufacturer" defaultMessage="Manufacturer" />}
                        fullWidth
                        disabled={!values?.manufacturerCountry}
                    />
                    <OnChangeField name="manufacturerCountry">
                        {(value, previousValue) => {
                            if (value.id !== previousValue.id) {
                                form.change("manufacturer", undefined);
                            }
                        }}
                    </OnChangeField>
                    <SelectField name="type" label={<FormattedMessage id="product.type" defaultMessage="Type" />} required fullWidth>
                        <MenuItem value="cap">
                            <FormattedMessage id="product.type.cap" defaultMessage="Cap" />
                        </MenuItem>
                        <MenuItem value="shirt">
                            <FormattedMessage id="product.type.shirt" defaultMessage="Shirt" />
                        </MenuItem>
                        <MenuItem value="tie">
                            <FormattedMessage id="product.type.tie" defaultMessage="Tie" />
                        </MenuItem>
                    </SelectField>
                    <SelectField
                        name="additionalTypes"
                        label={<FormattedMessage id="product.additionalTypes" defaultMessage="Additional Types" />}
                        fullWidth
                        multiple
                    >
                        <MenuItem value="cap">
                            <FormattedMessage id="product.type.cap" defaultMessage="Cap" />
                        </MenuItem>
                        <MenuItem value="shirt">
                            <FormattedMessage id="product.type.shirt" defaultMessage="Shirt" />
                        </MenuItem>
                        <MenuItem value="tie">
                            <FormattedMessage id="product.type.tie" defaultMessage="Tie" />
                        </MenuItem>
                    </SelectField>
                    <AsyncSelectField
                        fullWidth
                        name="category"
                        label={<FormattedMessage id="product.category" defaultMessage="Category" />}
                        loadOptions={loadProductCategories}
                        getOptionLabel={(option) => option.title}
                    />
                    <AsyncSelectField
                        fullWidth
                        name="tags"
                        label={<FormattedMessage id="product.tags" defaultMessage="Tags" />}
                        multiple
                        loadOptions={loadProductTags}
                        getOptionLabel={(option) => option.title}
                    />
                    <CheckboxField name="inStock" label={<FormattedMessage id="product.inStock" defaultMessage="In stock" />} fullWidth />
                    <Field name="image" isEqual={deepEqual}>
                        {createFinalFormBlock(rootBlocks.image)}
                    </Field>
                    <FileUploadField
                        label={<FormattedMessage id="product.priceList" defaultMessage="Price List" />}
                        name="priceList"
                        maxFileSize={1024 * 1024 * 4} // 4 MB
                        fullWidth
                    />
                    <FileUploadField
                        label={<FormattedMessage id="product.datasheets" defaultMessage="Datasheets" />}
                        name="datasheets"
                        multiple
                        maxFileSize={1024 * 1024 * 4} // 4 MB
                        fullWidth
                        layout="grid"
                    />
                    <Field
                        name="relatedImages"
                        component={FileField}
                        multiple
                        fullWidth
                        label={<FormattedMessage id="product.relatedImages" defaultMessage="Related images" />}
                        buttonText={<FormattedMessage id="product.relatedImages.choose" defaultMessage="Choose related images" />}
                    />
                    <DateTimePickerField
                        label={<FormattedMessage id="product.lastCheckedAt" defaultMessage="Last checked at" />}
                        name="lastCheckedAt"
                        fullWidth
                    />
                </>
            )}
        </FinalForm>
    );
}
