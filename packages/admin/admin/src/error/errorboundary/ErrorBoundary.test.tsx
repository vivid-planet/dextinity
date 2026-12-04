import { cleanup, render, screen } from "test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ErrorHandlerProvider } from "../errorHandler/ErrorHandlerProvider";
import { ErrorBoundary } from "./ErrorBoundary";

const Content = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) {
        throw new Error("Boom");
    }
    return <div>Content</div>;
};

describe("ErrorBoundary", () => {
    beforeEach(() => {
        // React logs caught errors via console.error; suppress to keep test output clean.
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    test("clears the error when a reset key changes", () => {
        const { rerender } = render(
            <ErrorBoundary resetKeys={["a"]}>
                <Content shouldThrow />
            </ErrorBoundary>,
        );
        expect(screen.getByText("An error has occurred")).toBeInTheDocument();

        rerender(
            <ErrorBoundary resetKeys={["b"]}>
                <Content shouldThrow={false} />
            </ErrorBoundary>,
        );

        expect(screen.getByText("Content")).toBeInTheDocument();
    });

    test("shows the error when the children throw null", () => {
        const ThrowNull = () => {
            throw null;
        };

        render(
            <ErrorBoundary>
                <ThrowNull />
            </ErrorBoundary>,
        );

        expect(screen.getByText("An error has occurred")).toBeInTheDocument();
    });

    test("keeps the error while the reset keys stay the same", () => {
        const { rerender } = render(
            <ErrorBoundary resetKeys={["a"]}>
                <Content shouldThrow />
            </ErrorBoundary>,
        );

        rerender(
            <ErrorBoundary resetKeys={["a"]}>
                <Content shouldThrow={false} />
            </ErrorBoundary>,
        );

        expect(screen.getByText("An error has occurred")).toBeInTheDocument();
    });

    test("shows the error when the children throw in the same update that changes a reset key", () => {
        const onError = vi.fn();
        const { rerender } = render(
            <ErrorHandlerProvider onError={onError}>
                <ErrorBoundary resetKeys={["a"]}>
                    <Content shouldThrow={false} />
                </ErrorBoundary>
            </ErrorHandlerProvider>,
        );

        rerender(
            <ErrorHandlerProvider onError={onError}>
                <ErrorBoundary resetKeys={["b"]}>
                    <Content shouldThrow />
                </ErrorBoundary>
            </ErrorHandlerProvider>,
        );

        expect(screen.getByText("An error has occurred")).toBeInTheDocument();
        expect(onError).toHaveBeenCalledTimes(1);
    });
});
