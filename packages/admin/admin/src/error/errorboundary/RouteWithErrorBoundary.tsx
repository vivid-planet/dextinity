import { Route, type RouteProps, useLocation } from "react-router";

import { ErrorBoundary } from "./ErrorBoundary";

const RouteWithErrorBoundary = (props: RouteProps) => {
    const { pathname, search } = useLocation();

    return (
        <ErrorBoundary key={JSON.stringify(props.path)} resetKeys={[pathname, search]}>
            <Route {...props} />
        </ErrorBoundary>
    );
};
export { RouteWithErrorBoundary };
