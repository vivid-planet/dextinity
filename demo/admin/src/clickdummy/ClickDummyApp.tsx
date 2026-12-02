import "@fontsource-variable/roboto-flex/full.css";

import { ApolloClient, ApolloProvider, InMemoryCache } from "@apollo/client";
import { Alert, ErrorDialogHandler, MainContent, MasterLayout, MuiThemeProvider, RouterMemoryRouter, SnackbarProvider } from "@dextinity/admin";
import { Assets, Dashboard, PageTree, Snips, Wrench } from "@dextinity/admin-icons";
import {
    ContentScopeProvider,
    createDamFileDependency,
    CurrentUserProvider,
    DamPage,
    DextinityConfigProvider,
    MasterMenu,
    type MasterMenuData,
    MasterMenuRoutes,
} from "@dextinity/cms-admin";
import { css, Global } from "@emotion/react";
import { styled } from "@mui/material/styles";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { AdminLanguageContext } from "@src/common/adminLanguage/AdminLanguageContext";
import MasterHeader from "@src/common/MasterHeader";
import dextinityConfig from "@src/dextinity-config.json";
import { Link } from "@src/documents/links/Link";
import { Page } from "@src/documents/pages/Page";
import fragmentTypes from "@src/fragmentTypes.json";
import { getLanguageConfig } from "@src/lang";
import { NewsDependency } from "@src/news/dependencies/NewsDependency";
import { PageTreeNodeDependency } from "@src/pageTree/PageTreeNodeDependency";
import { RedirectDependency } from "@src/redirects/RedirectsDependency";
import { createTheme } from "@src/theme";
import { HTML5toTouch } from "rdndmb-html5-to-touch";
import { useState } from "react";
import { DndProvider } from "react-dnd-multi-backend";
import { FormattedMessage, IntlProvider } from "react-intl";

import { mockApolloLink } from "./mockApolloLink";
import { PrototypeBar, prototypeBarHeight } from "./PrototypeBar";
import { PrototypeGuide } from "./PrototypeGuide";

const startFileId = "72dd3b38-e9b7-4add-8428-2caac2177fd1";

const siteConfigs = [
    {
        scope: { domain: "main", languages: ["en", "de"] },
        name: "Dextinity Site Main",
        domains: { main: "localhost:3000" },
        preloginEnabled: false,
        url: "",
    },
    {
        scope: { domain: "secondary", languages: ["en", "de"] },
        name: "Dextinity Site Secondary",
        domains: { main: "localhost:3000" },
        preloginEnabled: false,
        url: "",
    },
];

const apolloClient = new ApolloClient({
    link: mockApolloLink,
    cache: new InMemoryCache({ possibleTypes: fragmentTypes.possibleTypes }),
    defaultOptions: { watchQuery: { fetchPolicy: "cache-and-network" } },
});

const NotPartOfClickDummy = () => (
    <MainContent>
        <Alert severity="info" title={<FormattedMessage id="clickDummy.notPartOfClickDummy.title" defaultMessage="Not part of the click dummy" />}>
            <FormattedMessage
                id="clickDummy.notPartOfClickDummy.content"
                defaultMessage="This click dummy only covers the asset manager. Open Assets → 03.jpg → Dependents."
            />
        </Alert>
    </MainContent>
);

const placeholderRoute = (path: string) => ({ path, component: NotPartOfClickDummy });

const menu: MasterMenuData = [
    { type: "route", primary: "Dashboard", icon: <Dashboard />, route: placeholderRoute("/dashboard") },
    { type: "route", primary: "Page tree", icon: <PageTree />, route: placeholderRoute("/pages") },
    { type: "route", primary: "Assets", icon: <Assets />, route: { path: "/assets", render: () => <DamPage /> } },
    { type: "route", primary: "Project Snips", icon: <Snips />, route: placeholderRoute("/project-snips") },
    { type: "route", primary: "System", icon: <Wrench />, route: placeholderRoute("/system") },
];

const AppMenu = () => <MasterMenu menu={menu} />;

const { messages, dateFnsLocale, muiLocale } = getLanguageConfig("en");
const theme = createTheme(muiLocale);
const adminLanguage = { language: "en" as const, languages: ["en" as const], setLanguage: () => undefined };

export function ClickDummyApp() {
    const [appKey, setAppKey] = useState(0);
    const [isGuideOpen, setIsGuideOpen] = useState(false);

    return (
        <DextinityConfigProvider
            {...dextinityConfig}
            apiUrl=""
            adminUrl=""
            graphQLApiUrl="/graphql"
            dam={{ ...dextinityConfig.dam, scopeParts: ["domain"] }}
            dependencies={{
                entityDependencyMap: {
                    Page,
                    Link,
                    News: NewsDependency,
                    Redirect: RedirectDependency,
                    PageTreeNode: PageTreeNodeDependency,
                    DamFile: createDamFileDependency(),
                },
            }}
            siteConfigs={{
                configs: siteConfigs,
                resolveSiteConfigForScope: (configs, scope) => {
                    const siteConfig = configs.find((config) => config.scope.domain === scope.domain) ?? configs[0];
                    return { url: siteConfig.url, preloginEnabled: false, blockPreviewBaseUrl: "", sitePreviewApiUrl: "" };
                },
            }}
            contentLanguage={{ resolveContentLanguageForScope: (scope) => scope.language }}
        >
            <ApolloProvider client={apolloClient}>
                <AdminLanguageContext.Provider value={adminLanguage}>
                    <IntlProvider locale="en" messages={messages}>
                        <MuiThemeProvider theme={theme}>
                            <LocalizationProvider adapterLocale={dateFnsLocale} dateAdapter={AdapterDateFns}>
                                <DndProvider options={HTML5toTouch}>
                                    <SnackbarProvider>
                                        <ErrorDialogHandler />
                                        <CurrentUserProvider>
                                            <PrototypeBar
                                                onStartGuide={() => {
                                                    setAppKey((key) => key + 1);
                                                    setIsGuideOpen(true);
                                                }}
                                                onRestart={() => setAppKey((key) => key + 1)}
                                            />
                                            {isGuideOpen && <PrototypeGuide key={`guide-${appKey}`} onClose={() => setIsGuideOpen(false)} />}
                                            <AppViewport key={`app-${appKey}`}>
                                                <RouterMemoryRouter initialEntries={[`/main/en/assets/${startFileId}/edit/form/dependents`]}>
                                                    <Global
                                                        styles={css`
                                                            body {
                                                                margin: 0;
                                                            }
                                                            .MuiDialog-container {
                                                                padding-top: ${prototypeBarHeight}px;
                                                            }
                                                        `}
                                                    />
                                                    <ContentScopeProvider>
                                                        {() => (
                                                            <MasterLayout headerComponent={MasterHeader} menuComponent={AppMenu}>
                                                                <MasterMenuRoutes menu={menu} />
                                                            </MasterLayout>
                                                        )}
                                                    </ContentScopeProvider>
                                                </RouterMemoryRouter>
                                            </AppViewport>
                                        </CurrentUserProvider>
                                    </SnackbarProvider>
                                </DndProvider>
                            </LocalizationProvider>
                        </MuiThemeProvider>
                    </IntlProvider>
                </AdminLanguageContext.Provider>
            </ApolloProvider>
        </DextinityConfigProvider>
    );
}

// The transform makes this the containing block of the admin's fixed header and menu, so they start below the prototype bar
const AppViewport = styled("div")`
    margin-top: ${prototypeBarHeight}px;
    height: calc(100vh - ${prototypeBarHeight}px);
    overflow: auto;
    transform: translateZ(0);
`;
