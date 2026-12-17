import "@fontsource-variable/roboto-flex/full.css";

import { ApolloProvider } from "@apollo/client/react";
import { ErrorDialogHandler, MuiThemeProvider, RouterBrowserRouter, SnackbarProvider, useStoredState } from "@dextinity/admin";
import { BrevoConfigProvider } from "@dextinity/brevo-admin";
import {
    ActionLogDialogProvider,
    AiModeProvider,
    AzureAiTranslatorProvider,
    type ContentScope,
    ContentScopeProvider,
    createDamFileEntityMeta,
    CurrentUserProvider,
    DextinityConfigProvider,
    SitePreview,
} from "@dextinity/cms-admin";
import { css, Global } from "@emotion/react";
import { DataGridPro } from "@mui/x-data-grid-pro";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { LicenseInfo } from "@mui/x-license";
import { createApolloClient } from "@src/common/apollo/createApolloClient";
import { createConfig } from "@src/config";
import { PageTreeNodeEntityMeta } from "@src/pageTree/PageTreeNodeEntityMeta";
import type { ContentScope as BaseContentScope } from "@src/site-configs";
import { createTheme } from "@src/theme";
import { HTML5toTouch } from "rdndmb-html5-to-touch";
import { useEffect, useMemo } from "react";
import { DndProvider } from "react-dnd-multi-backend";
import { FormattedMessage, IntlProvider } from "react-intl";
import { Route, Routes } from "react-router";

import { AdminLanguageContext } from "./common/adminLanguage/AdminLanguageContext";
import { AppMasterLayout } from "./common/AppMasterLayout";
import { additionalPageTreeNodeFieldsFragment } from "./common/EditPageNode";
import { pageTreeDocumentTypes } from "./common/MasterMenu";
import { ImportFromPicsum } from "./dam/ImportFromPicsum";
import { Link } from "./documents/links/Link";
import { Page } from "./documents/pages/Page";
import type { GQLPermission } from "./graphql.generated";
import {
    getClosestSupportedLanguageFromBrowserLanguages,
    getLanguageConfig,
    isSupportedLanguage,
    type SupportedLanguage,
    supportedLanguages,
} from "./lang";
import { NewsDetailBlock } from "./news/blocks/NewsDetailBlock";
import { NewsLinkBlock } from "./news/blocks/NewsLinkBlock";
import { NewsListBlock } from "./news/blocks/NewsListBlock";
import { NewsEntityMeta } from "./news/NewsEntityMeta";
import { getPageTreeBasePath, pageTreeCategories } from "./pageTree/pageTreeCategories";
import { ManufacturerEntityMeta } from "./products/ManufacturerEntityMeta";
import { ProductEntityMeta } from "./products/ProductEntityMeta";
import { RedirectEntityMeta } from "./redirects/RedirectEntityMeta";

const GlobalStyle = () => (
    <Global
        styles={css`
            body {
                margin: 0;
            }
        `}
    />
);
const config = createConfig();
const apolloClient = createApolloClient(config.apiUrl);

declare module "@dextinity/cms-admin" {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface ContentScope extends BaseContentScope {}

    export interface PermissionOverrides {
        permission: GQLPermission;
    }
}

LicenseInfo.setLicenseKey(config.muiLicenseKey);

export function App() {
    // Only an explicit choice is stored, so the browser language keeps applying until the user picks one
    const [selectedLanguage, setSelectedLanguage] = useStoredState<SupportedLanguage | null>("adminLanguage", null);
    const language = isSupportedLanguage(selectedLanguage) ? selectedLanguage : getClosestSupportedLanguageFromBrowserLanguages();
    const { messages, dateFnsLocale, muiLocale } = useMemo(() => getLanguageConfig(language), [language]);
    const theme = useMemo(() => createTheme(muiLocale), [muiLocale]);
    const adminLanguage = useMemo(
        () => ({
            language,
            languages: supportedLanguages,
            setLanguage: setSelectedLanguage,
        }),
        [language, setSelectedLanguage],
    );

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    return (
        <DextinityConfigProvider
            {...config}
            graphQLApiUrl={`${config.apiUrl}/graphql`}
            onError={(error, errorInfo) => {
                console.error("Error caught by error boundary", error, errorInfo.componentStack);
            }}
            pageTree={{
                categories: pageTreeCategories,
                documentTypes: pageTreeDocumentTypes,
                additionalPageTreeNodeFragment: additionalPageTreeNodeFieldsFragment,
                scopeParts: ["domain", "language"],
                getBasePath: getPageTreeBasePath,
            }}
            redirects={{
                scopeParts: ["domain"],
                enableRedirectType: true,
            }}
            dataGrid={{
                component: DataGridPro,
            }}
            dam={{
                ...config.dam,
                scopeParts: ["domain"],
                additionalToolbarItems: <ImportFromPicsum />,
                importSources: {
                    picsum: {
                        label: <FormattedMessage id="dam.importSource.picsum.label" defaultMessage="Lorem Picsum" />,
                    },
                },
                contentGeneration: {
                    generateAltText: true,
                    generateImageTitle: true,
                },
            }}
            entityMeta={{
                Page,
                Link,
                News: NewsEntityMeta,
                Redirect: RedirectEntityMeta,
                PageTreeNode: PageTreeNodeEntityMeta,
                Product: ProductEntityMeta,
                Manufacturer: ManufacturerEntityMeta,
                DamFile: createDamFileEntityMeta(),
            }}
            siteConfigs={{
                configs: config.siteConfigs,
                resolveSiteConfigForScope: (configs, scope) => {
                    const siteConfig = configs.find((config) => {
                        return config.scope.domain === scope.domain;
                    });

                    if (!siteConfig) {
                        throw new Error(`siteConfig not found for domain ${scope.domain}`);
                    }
                    return {
                        url: siteConfig.url,
                        preloginEnabled: siteConfig.preloginEnabled || false,
                        blockPreviewBaseUrl: `${config.previewUrl}/block-preview/${scope.domain}/${scope.language}`,
                        sitePreviewApiUrl: `${config.previewUrl}/site-preview`,
                    };
                },
            }}
            buildInformation={{ date: config.buildDate, number: config.buildNumber, commitHash: config.commitSha }}
            contentLanguage={{ resolveContentLanguageForScope: (scope: ContentScope) => scope.language }}
            blocks={{
                isBlockSupported: (block, scope) => {
                    if (scope.domain === "main") {
                        return true;
                    } else {
                        return block.name !== NewsDetailBlock.name && block.name !== NewsListBlock.name && block.name !== NewsLinkBlock.name;
                    }
                },
            }}
        >
            <BrevoConfigProvider
                value={{
                    scopeParts: ["domain", "language"],
                    apiUrl: config.apiUrl,
                    resolvePreviewUrlForScope: (scope: ContentScope) => {
                        const siteConfig = config.siteConfigs.find((c) => c.scope.domain === scope.domain);
                        if (!siteConfig) {
                            throw new Error(`Could not find site config for domain ${scope.domain}`);
                        }
                        return `${siteConfig.url}/block-preview/${scope.domain}/${scope.language}/brevo-email-campaign`;
                    },
                    allowAddingContactsWithoutDoi: config.brevo.allowAddingContactsWithoutDoi,
                }}
            >
                <ApolloProvider client={apolloClient}>
                    <AdminLanguageContext.Provider value={adminLanguage}>
                        <IntlProvider locale={language} messages={messages}>
                            <MuiThemeProvider theme={theme}>
                                <LocalizationProvider adapterLocale={dateFnsLocale} dateAdapter={AdapterDateFns}>
                                    <DndProvider options={HTML5toTouch}>
                                        <SnackbarProvider>
                                            <ErrorDialogHandler />
                                            <CurrentUserProvider>
                                                <RouterBrowserRouter>
                                                    <GlobalStyle />
                                                    <ContentScopeProvider>
                                                        {() => (
                                                            <AzureAiTranslatorProvider enabled showApplyTranslationDialog>
                                                                <ActionLogDialogProvider>
                                                                    <Routes>
                                                                        <Route
                                                                            path="preview/*"
                                                                            element={
                                                                                <SitePreview
                                                                                    resolvePath={(path: string, scope) => {
                                                                                        return `/${scope.language}${path}`;
                                                                                    }}
                                                                                />
                                                                            }
                                                                        />
                                                                        <Route
                                                                            path="*"
                                                                            element={
                                                                                <AiModeProvider
                                                                                    webComponentScriptSrc={config.aiHubWebComponentScriptSrc}
                                                                                    widgetId={config.aiHubWidgetId}
                                                                                    aiHubProxyUrl={`${config.apiUrl}/ai-hub`}
                                                                                    mcpServerUrl={`${config.apiUrl}/mcp`}
                                                                                >
                                                                                    <AppMasterLayout />
                                                                                </AiModeProvider>
                                                                            }
                                                                        />
                                                                    </Routes>
                                                                </ActionLogDialogProvider>
                                                            </AzureAiTranslatorProvider>
                                                        )}
                                                    </ContentScopeProvider>
                                                </RouterBrowserRouter>
                                            </CurrentUserProvider>
                                        </SnackbarProvider>
                                    </DndProvider>
                                </LocalizationProvider>
                            </MuiThemeProvider>
                        </IntlProvider>
                    </AdminLanguageContext.Provider>
                </ApolloProvider>
            </BrevoConfigProvider>
        </DextinityConfigProvider>
    );
}
