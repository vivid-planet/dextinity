export const dynamic = "error";

import { setServerIntl } from "@dextinity/site-nextjs/server";
import { StatTile, Theme } from "@dextinity/ui";
import { setServerLabels } from "@dextinity/ui/server";
import { createUiLabels } from "@src/uiLabels/createUiLabels";
import { UiLabelsDialogExample } from "@src/uiLabels/UiLabelsDialogExample";
import { loadMessages } from "@src/util/loadMessages";
import { getSiteConfigForDomain } from "@src/util/siteConfig";
import { notFound } from "next/navigation";
import { createIntl } from "react-intl/server";

export default async function UiLabelsPage({ params }: PageProps<"/[visibility]/[domain]/[language]/ui-labels">) {
    const { domain, language } = await params;
    if (!getSiteConfigForDomain(domain).scope.languages.includes(language)) {
        notFound();
    }
    const messages = await loadMessages(language);
    setServerIntl(language, messages);
    setServerLabels(createUiLabels(createIntl({ locale: language, defaultLocale: language, messages })));

    return (
        <Theme>
            <StatTile label="Orders" value="312" trend="up" />
            <UiLabelsDialogExample />
        </Theme>
    );
}
