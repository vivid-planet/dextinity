import { Fragment, StrictMode, Suspense, use } from "react";
import { Link, useLocation } from "react-router";
import { cleanup, fireEvent, render, waitFor } from "test-utils";
import { afterEach, expect, test, vi } from "vitest";

import { RouterBrowserRouter } from "./BrowserRouter";

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
});

test("disposes every router it creates in StrictMode", () => {
    const addEventListener = vi.spyOn(window, "addEventListener");
    const removeEventListener = vi.spyOn(window, "removeEventListener");
    const countPopStateListeners = (spy: typeof addEventListener) => spy.mock.calls.filter(([type]) => type === "popstate").length;

    const rendered = render(
        <StrictMode>
            <RouterBrowserRouter>
                <Link to="/next">next</Link>
            </RouterBrowserRouter>
        </StrictMode>,
        { wrapper: Fragment },
    );
    expect(rendered.getByText("next")).toBeInTheDocument();

    rendered.unmount();

    expect(countPopStateListeners(addEventListener)).toBeGreaterThan(0);
    expect(countPopStateListeners(removeEventListener)).toBe(countPopStateListeners(addEventListener));
});

test("navigates in StrictMode", async () => {
    const rendered = render(
        <StrictMode>
            <RouterBrowserRouter>
                <Link to="/next">next</Link>
            </RouterBrowserRouter>
        </StrictMode>,
        { wrapper: Fragment },
    );

    fireEvent.click(rendered.getByText("next"));

    await waitFor(() => {
        expect(window.location.pathname).toBe("/next");
    });
});

test("doesn't run navigations as transitions", async () => {
    // A transition would keep showing the previous location until the suspended render resolves.
    // Urgent renders during that time would see the previous location and the transition renders the new one (e.g. alternating DataGrid queries).
    const pendingPromise = new Promise<never>(() => {});
    const SuspendOnNext = () => {
        const location = useLocation();
        if (location.pathname === "/next") {
            use(pendingPromise);
        }
        return <Link to="/next">next</Link>;
    };

    const rendered = render(
        <RouterBrowserRouter>
            <Suspense fallback="loading">
                <SuspendOnNext />
            </Suspense>
        </RouterBrowserRouter>,
        { wrapper: Fragment },
    );

    fireEvent.click(rendered.getByText("next"));

    await waitFor(() => {
        expect(rendered.getByText("loading")).toBeInTheDocument();
    });
});
