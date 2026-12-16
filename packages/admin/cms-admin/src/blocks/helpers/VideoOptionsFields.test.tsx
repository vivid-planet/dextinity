import { Form } from "react-final-form";
import { afterEach, describe, expect, it } from "vitest";

import { cleanup, fireEvent, render, screen } from "../../testing/test-utils";
import { VideoOptionsFields } from "./VideoOptionsFields";

type FormValues = { autoplay?: boolean; showControls?: boolean; loop?: boolean; isDecorative?: boolean };

const renderFields = (initialValues: FormValues) => {
    let currentValues: FormValues = initialValues;

    render(
        <Form<FormValues> onSubmit={() => {}} initialValues={initialValues}>
            {({ values }) => {
                currentValues = values;
                return <VideoOptionsFields />;
            }}
        </Form>,
    );

    return { getValues: () => currentValues };
};

describe("VideoOptionsFields", () => {
    afterEach(() => {
        cleanup();
    });

    it("should allow marking a video without controls as decorative", () => {
        const { getValues } = renderFields({ autoplay: true, showControls: false });

        fireEvent.click(screen.getByLabelText("Decorative video"));

        expect(getValues().isDecorative).toBe(true);
    });

    it("should not allow marking a video with controls as decorative", () => {
        renderFields({ showControls: true });

        expect(screen.getByLabelText<HTMLInputElement>("Decorative video").disabled).toBe(true);
    });

    it("should unmark a decorative video when its controls are shown", () => {
        const { getValues } = renderFields({ autoplay: true, showControls: false, isDecorative: true });

        fireEvent.click(screen.getByLabelText("Show controls"));

        expect(getValues()).toMatchObject({ showControls: true, isDecorative: false });
        expect(screen.getByLabelText<HTMLInputElement>("Decorative video").disabled).toBe(true);
    });
});
