import { gql } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import type { MockLink } from "@apollo/client/testing";
import { MockedProvider } from "@apollo/client/testing/react";
import type { FunctionComponent } from "react";

import { SaveButton } from "../common/buttons/SaveButton";
import { FinalForm, useFormApiRef } from "../FinalForm";
import { Field } from "../form/Field";
import { FinalFormInput } from "../form/FinalFormInput";
import { FormSection } from "../form/FormSection";

export default {
    title: "Docs/Form/Components/FinalForm",
};

export const BasicFinalForm = {
    render: () => {
        return (
            <FinalForm
                mode="add"
                onSubmit={(values) => {
                    window.alert(JSON.stringify(values));
                }}
            >
                <FormSection>
                    <Field label="First name" name="firstname" placeholder="John" component={FinalFormInput} fullWidth />
                    <Field label="Last name" name="lastname" placeholder="Doe" component={FinalFormInput} fullWidth />
                </FormSection>
                <SaveButton type="submit" />
            </FinalForm>
        );
    },

    name: "Basic FinalForm",
};

export const FinalFormApiRef = {
    render: () => {
        const apiRef = useFormApiRef();
        return (
            <div>
                <FinalForm
                    apiRef={apiRef}
                    mode="add"
                    onSubmit={(values) => {
                        window.alert(JSON.stringify(values));
                    }}
                >
                    <FormSection>
                        <Field label="First name" name="firstname" placeholder="John" component={FinalFormInput} fullWidth />
                        <Field label="Last name" name="lastname" placeholder="Doe" component={FinalFormInput} fullWidth />
                    </FormSection>
                </FinalForm>
                <button
                    onClick={() => {
                        //Using apiRef can access FormApi outside of <FinalForm>
                        apiRef.current?.submit();
                    }}
                >
                    submit
                </button>
            </div>
        );
    },

    name: "FinalForm ApiRef",
};

export const SubmitMutationBestPractices = () => {
    const updateUserMutation = gql`
        mutation UpdateUser($id: ID!, $input: UpdateUserInput!) {
            user: updateUser(id: $id, input: $input) {
                id
                firstname
                lastname
            }
        }
    `;

    const mocks: Array<MockLink.MockedResponse> = [
        {
            request: {
                query: updateUserMutation,
                variables: {
                    id: 1,
                    input: {
                        firstname: "John",
                        lastname: "Doe",
                    },
                },
            },
            result: {
                data: {
                    user: {
                        id: 1,
                        firstname: "John",
                        lastname: "Doe",
                    },
                },
            },
        },
    ];

    interface InnerFormProps {
        id: number;
    }
    const InnerForm: FunctionComponent<InnerFormProps> = ({ id }) => {
        const client = useApolloClient();

        return (
            <FinalForm
                mode="add"
                onSubmit={async (values) => {
                    // use client.mutate instead of useMutation() hook
                    const result = await client.mutate({
                        mutation: updateUserMutation,
                        variables: {
                            id,
                            input: {
                                firstname: values.firstname,
                                lastname: values.lastname,
                            },
                        },
                    });

                    window.alert(`Result: ${JSON.stringify(result)}`);
                }}
                initialValues={{
                    firstname: "",
                    lastname: "",
                }}
            >
                <FormSection>
                    <Field label="First name" name="firstname" placeholder="John" component={FinalFormInput} fullWidth />
                    <Field label="Last name" name="lastname" placeholder="Doe" component={FinalFormInput} fullWidth />
                </FormSection>
                <SaveButton type="submit" />
            </FinalForm>
        );
    };

    return (
        <MockedProvider mocks={mocks}>
            <InnerForm id={1} />
        </MockedProvider>
    );
};
