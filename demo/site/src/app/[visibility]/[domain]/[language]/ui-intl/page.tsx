export const dynamic = "error";

import { StatTile, Theme } from "@dextinity/ui";
import { setUiServerIntl } from "@dextinity/ui/server";
import { UiIntlDialogExample } from "@src/uiIntl/UiIntlDialogExample";
import { loadMessages } from "@src/util/loadMessages";
import { getSiteConfigForDomain } from "@src/util/siteConfig";
import { notFound } from "next/navigation";

export default async function UiIntlPage({ params }: PageProps<"/[visibility]/[domain]/[language]/ui-intl">) {
    const { domain, language } = await params;
    if (!getSiteConfigForDomain(domain).scope.languages.includes(language)) {
        notFound();
    }
    setUiServerIntl(language, await loadMessages(language));

    return (
        <Theme>
            <StatTile label="Orders" value="312" trend="up" />
            <UiIntlDialogExample />
        </Theme>
    );
}
