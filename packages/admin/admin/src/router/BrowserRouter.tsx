import type { PropsWithChildren } from "react";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";

import { createRouterRoutes, RouterChildrenProvider, useDataRouter } from "./internal/dataRouter";

export interface RouterBrowserRouterProps {
    /**
     * Only read when the router is created.
     */
    basename?: string;
}

/**
 * A data router using the browser history. Includes the `RouterPromptHandler`, which shows the confirmation dialog for `RouterPrompt`s.
 */
export const RouterBrowserRouter = ({ basename, children }: PropsWithChildren<RouterBrowserRouterProps>) => {
    const router = useDataRouter(() => createBrowserRouter(createRouterRoutes(), { basename }));

    // Without transitions: otherwise urgent renders during a navigation still see the previous location, e.g. useDataGridUrlState would alternate between the previous and the new state
    return <RouterChildrenProvider value={children}>{router && <RouterProvider router={router} useTransitions={false} />}</RouterChildrenProvider>;
};
