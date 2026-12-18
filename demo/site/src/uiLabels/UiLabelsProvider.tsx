"use client";

import { LabelsProvider } from "@dextinity/ui";
import { type PropsWithChildren, useMemo } from "react";
import { useIntl } from "react-intl";

import { createUiLabels } from "./createUiLabels";

export function UiLabelsProvider({ children }: PropsWithChildren) {
    const intl = useIntl();
    const labels = useMemo(() => createUiLabels(intl), [intl]);
    return <LabelsProvider labels={labels}>{children}</LabelsProvider>;
}
