import { SaveButton } from "../../../common/buttons/SaveButton";
import { FinalForm } from "../../../FinalForm";
import { Field } from "../../../form/Field";
import { FinalFormInput } from "../../../form/FinalFormInput";
import { FormSection } from "../../../form/FormSection";

export default {
    title: "Docs/Form/Overview",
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
