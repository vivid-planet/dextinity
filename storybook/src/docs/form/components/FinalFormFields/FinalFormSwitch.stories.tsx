import { Button, FinalForm, SwitchField } from "@dextinity/admin";

import { storyRouterDecorator } from "../../../../story-router.decorator";

export default {
    title: "Docs/Form/Components/FinalForm Fields/FinalForm Switch",
    decorators: [storyRouterDecorator()],
};

export const Default = {
    render: () => {
        return (
            <FinalForm
                mode="add"
                onSubmit={(values) => {
                    alert(JSON.stringify(values, null, 4));
                }}
            >
                <SwitchField name="switch" fieldLabel="FinalFormSwitch" label={(checked) => (checked ? "On" : "Off")} fullWidth />
                <SwitchField
                    name="switchDisabled"
                    fieldLabel="FinalFormSwitch disabled"
                    label={(checked) => (checked ? "On" : "Off")}
                    fullWidth
                    disabled
                />
                <Button type="submit">Submit</Button>
            </FinalForm>
        );
    },

    name: "FinalFormSwitch",
};
