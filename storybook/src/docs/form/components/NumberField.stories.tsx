import { FinalForm, NumberField } from "@dextinity/admin";

import { storyRouterDecorator } from "../../../story-router.decorator";

export default {
    title: "Docs/Form/Components/NumberField",
    decorators: [storyRouterDecorator()],
};

export const Basic = {
    render: () => {
        return (
            <FinalForm mode="add" onSubmit={() => {}}>
                <NumberField name="number" label="Number" fullWidth />
            </FinalForm>
        );
    },

    name: "NumberField",
};

export const WithDecimals = {
    render: () => {
        return (
            <FinalForm mode="add" onSubmit={() => {}}>
                <NumberField name="number" label="Number with three decimals" decimals={3} fullWidth />
            </FinalForm>
        );
    },
};

export const Currency = () => {
    return (
        <FinalForm mode="add" onSubmit={() => {}}>
            <NumberField name="number" label="Currency with currency sign before the value" startAdornment="€" decimals={2} fullWidth />
            <NumberField name="number" label="Currency with currency sign after the value" endAdornment="€" decimals={2} fullWidth />
        </FinalForm>
    );
};
