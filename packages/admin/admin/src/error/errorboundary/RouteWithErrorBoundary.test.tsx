import { createMemoryHistory } from "history";
import { useEffect } from "react";
import { Route, type RouteComponentProps, Router, Switch } from "react-router";
import { act, cleanup, render, screen } from "test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ErrorHandlerProvider } from "../errorHandler/ErrorHandlerProvider";
import { RouteWithErrorBoundary } from "./RouteWithErrorBoundary";

const ProductsGrid = ({ onMount }: { onMount: () => void }) => {
    useEffect(onMount, [onMount]);
    return <div>Products grid</div>;
};

const ProductDetail = ({ match, location }: RouteComponentProps<{ id: string }>) => {
    if (match.params.id === "broken" || new URLSearchParams(location.search).has("broken")) {
        throw new Error("Failed to load product");
    }
    return <div>Product {match.params.id}</div>;
};

function renderProductsRoute(initialPath: string) {
    const history = createMemoryHistory({ initialEntries: [initialPath] });
    const onGridMount = vi.fn();

    render(
        <Router history={history}>
            <Switch>
                <RouteWithErrorBoundary path="/products">
                    <Switch>
                        <Route exact path="/products">
                            <ProductsGrid onMount={onGridMount} />
                        </Route>
                        <Route path="/products/:id" component={ProductDetail} />
                    </Switch>
                </RouteWithErrorBoundary>
            </Switch>
        </Router>,
    );

    return { history, onGridMount };
}

describe("RouteWithErrorBoundary", () => {
    beforeEach(() => {
        // React logs caught errors via console.error; suppress to keep test output clean.
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    test("renders the children again after navigating away from an error within the same route", () => {
        const { history } = renderProductsRoute("/products/broken");
        expect(screen.getByText("An error has occurred")).toBeInTheDocument();

        act(() => history.push("/products"));

        expect(screen.queryByText("An error has occurred")).not.toBeInTheDocument();
        expect(screen.getByText("Products grid")).toBeInTheDocument();
    });

    test("renders the children again after a search change", () => {
        const { history } = renderProductsRoute("/products/1?broken");
        expect(screen.getByText("An error has occurred")).toBeInTheDocument();

        act(() => history.push("/products/1"));

        expect(screen.getByText("Product 1")).toBeInTheDocument();
    });

    test("keeps the error when only the router location changes but not the location passed by Switch", () => {
        const history = createMemoryHistory({ initialEntries: ["/products/broken"] });
        const onError = vi.fn();

        render(
            <ErrorHandlerProvider onError={onError}>
                <Router history={history}>
                    <Switch location={{ pathname: "/products/broken", search: "", hash: "", state: undefined }}>
                        <RouteWithErrorBoundary path="/products/:id" component={ProductDetail} />
                    </Switch>
                </Router>
            </ErrorHandlerProvider>,
        );

        act(() => history.push("/somewhere-else"));

        expect(screen.getByText("An error has occurred")).toBeInTheDocument();
        expect(onError).toHaveBeenCalledTimes(1);
    });

    test("doesn't remount the children when navigating without an error", () => {
        const { history, onGridMount } = renderProductsRoute("/products");
        expect(onGridMount).toHaveBeenCalledTimes(1);

        act(() => history.push("/products?page=2"));

        expect(screen.getByText("Products grid")).toBeInTheDocument();
        expect(onGridMount).toHaveBeenCalledTimes(1);
    });
});
