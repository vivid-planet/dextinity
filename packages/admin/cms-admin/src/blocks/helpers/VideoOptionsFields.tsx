import { OnChangeField, SwitchField } from "@dextinity/admin";
import { useForm, useFormState } from "react-final-form";
import { FormattedMessage } from "react-intl";

export const VideoOptionsFields = () => {
    const form = useForm();
    const { values } = useFormState<{ showControls?: boolean }>({ subscription: { values: true } });
    return (
        <>
            <SwitchField name="autoplay" label={<FormattedMessage id="dextinity.blocks.video.autoplay" defaultMessage="Autoplay" />} />
            <SwitchField name="loop" label={<FormattedMessage id="dextinity.blocks.video.loop" defaultMessage="Loop" />} />
            <SwitchField name="showControls" label={<FormattedMessage id="dextinity.blocks.video.showControls" defaultMessage="Show controls" />} />
            <SwitchField
                name="isDecorative"
                label={<FormattedMessage id="dextinity.blocks.video.isDecorative" defaultMessage="Decorative video" />}
                helperText={
                    <FormattedMessage
                        id="dextinity.blocks.video.isDecorative.helperText"
                        defaultMessage="Hides the video from screen readers. Only available without controls."
                    />
                }
                disabled={values.showControls}
            />
            {/* case: autoplay = false and showControls = false is not allowed */}
            <OnChangeField name="autoplay">
                {(value, previousValue) => {
                    if (!value && previousValue) {
                        form.change("showControls", true);
                    }
                }}
            </OnChangeField>
            <OnChangeField name="showControls">
                {(value, previousValue) => {
                    if (!value && previousValue) {
                        form.change("autoplay", true);
                    }
                    // aria-hidden would hide the controls from screen readers
                    if (value && !previousValue) {
                        form.change("isDecorative", false);
                    }
                }}
            </OnChangeField>
        </>
    );
};
