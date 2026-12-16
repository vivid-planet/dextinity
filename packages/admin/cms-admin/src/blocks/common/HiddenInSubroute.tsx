import type { PropsWithChildren } from "react";
import { Route, useRouteMatch } from "react-router";

export const HiddenInSubroute = ({ children }: PropsWithChildren) => {
    const match = useRouteMatch();

    return (
        <Route path={match.url} exact>
            {children}
        </Route>
    );
};
