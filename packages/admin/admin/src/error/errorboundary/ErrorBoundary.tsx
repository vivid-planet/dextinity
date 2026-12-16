import { ChevronDown, ChevronRight, Error } from "@dextinity/admin-icons";
// eslint-disable-next-line no-restricted-imports
import { Alert as MuiAlert, type AlertProps, type ComponentsOverrides, Typography } from "@mui/material";
import { css, type Theme, useThemeProps } from "@mui/material/styles";
import { Component, type ErrorInfo, type PropsWithChildren, type ReactNode } from "react";
import { FormattedMessage } from "react-intl";

import { createComponentSlot } from "../../helpers/createComponentSlot";
import type { ThemedComponentBaseProps } from "../../helpers/ThemedComponentBaseProps";
import { useErrorHandler } from "../errorHandler/ErrorHandlerProvider";

export type ErrorBoundaryClassKey =
    | "alert"
    | "message"
    | "exceptionDetails"
    | "exceptionSummary"
    | "exceptionSummaryIcon"
    | "exceptionSummaryIconOpened"
    | "exceptionSummaryIconClosed"
    | "exceptionSummaryTitle"
    | "exceptionStackTrace";

type OwnerState = {
    showDetails?: boolean;
};

export type ErrorBoundaryProps = PropsWithChildren<{
    userErrorMessage?: ReactNode;
    variant?: AlertProps["variant"];
    icon?: AlertProps["icon"];
    toggleDetailsOpenedIcon?: ReactNode;
    toggleDetailsClosedIcon?: ReactNode;
    key?: string | number;
    /**
     * Clears the error and renders the children again when any of these values changes while an error is shown.
     */
    resetKeys?: readonly unknown[];
}> &
    ThemedComponentBaseProps<{
        alert: typeof MuiAlert;
        message: typeof Typography;
        exceptionDetails: "details";
        exceptionSummary: "summary";
        exceptionSummaryIconOpened: "div";
        exceptionSummaryIconClosed: "div";
        exceptionSummaryTitle: typeof Typography;
        exceptionStackTrace: typeof Typography;
    }>;

type CoreErrorBoundaryProps = ErrorBoundaryProps & {
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
};

interface IErrorBoundaryState {
    hasError?: boolean;
    error?: unknown;
    errorInfo?: ErrorInfo;
    showDetails?: boolean;
}

const Alert = createComponentSlot(MuiAlert)<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "alert",
})();

const Message = createComponentSlot(Typography)<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "message",
})();

const ExceptionDetails = createComponentSlot("details")<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "exceptionDetails",
})(css`
    white-space: pre-wrap;
`);

const ExceptionSummary = createComponentSlot("summary")<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "exceptionSummary",
})(
    ({ theme }) => css`
        display: flex;
        align-items: center;
        cursor: pointer;
        outline: none;
        padding-top: ${theme.spacing(2)};

        &:first-of-type {
            list-style-type: none;
        }
    `,
);

const ExceptionSummaryIconOpen = createComponentSlot("div")<ErrorBoundaryClassKey, OwnerState>({
    componentName: "ErrorBoundary",
    slotName: "exceptionSummaryIconOpened",
    classesResolver() {
        return ["exceptionSummaryIcon"];
    },
})(
    ({ ownerState }) => css`
        align-items: center;
        display: flex;

        ${
            ownerState.showDetails &&
            css`
                display: none;
            `
        }
    `,
);

const ExceptionSummaryIconClosed = createComponentSlot("div")<ErrorBoundaryClassKey, OwnerState>({
    componentName: "ErrorBoundary",
    slotName: "exceptionSummaryIconClosed",
    classesResolver() {
        return ["exceptionSummaryIcon"];
    },
})(
    ({ ownerState }) => css`
        align-items: center;
        display: none;

        ${
            ownerState.showDetails &&
            css`
                display: flex;
            `
        }
    `,
);

const ExceptionSummaryTitle = createComponentSlot(Typography)<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "exceptionSummaryTitle",
})(
    ({ theme }) => css`
        font-weight: ${theme.typography.fontWeightBold};
        padding-left: ${theme.spacing(1)};
    `,
);

const ExceptionStackTrace = createComponentSlot(Typography)<ErrorBoundaryClassKey>({
    componentName: "ErrorBoundary",
    slotName: "exceptionStackTrace",
})();

export const ErrorBoundary = (inProps: ErrorBoundaryProps) => {
    const props = useThemeProps({ props: inProps, name: "DextinityAdminErrorBoundary" });
    const { onError } = useErrorHandler();
    return <CoreErrorBoundary {...props} onError={onError} />;
};

function haveResetKeysChanged(prevResetKeys: readonly unknown[] = [], resetKeys: readonly unknown[] = []) {
    return prevResetKeys.length !== resetKeys.length || prevResetKeys.some((key, index) => !Object.is(key, resetKeys[index]));
}

class CoreErrorBoundary extends Component<CoreErrorBoundaryProps, IErrorBoundaryState> {
    constructor(props: CoreErrorBoundaryProps) {
        super(props);
        this.state = {};
    }

    public static getDerivedStateFromError(error: unknown): Partial<IErrorBoundaryState> {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        this.setState({ errorInfo });
        this.props.onError?.(error, errorInfo);
    }

    public componentDidUpdate(prevProps: CoreErrorBoundaryProps, prevState: IErrorBoundaryState) {
        // Checking prevState instead of this.state ignores a key change in the same update that caused the error
        if (prevState.hasError && haveResetKeysChanged(prevProps.resetKeys, this.props.resetKeys)) {
            this.setState({ hasError: false, error: undefined, errorInfo: undefined, showDetails: undefined });
        }
    }

    public render() {
        const {
            variant = "filled",
            icon = <Error />,
            toggleDetailsOpenedIcon = <ChevronRight fontSize="small" />,
            toggleDetailsClosedIcon = <ChevronDown fontSize="small" />,
            children,
            slotProps,
            userErrorMessage,
            key,
            onError,
            resetKeys,
            ...restProps
        } = this.props;
        const { hasError, error, errorInfo, showDetails } = this.state;

        const ownerState: OwnerState = {
            showDetails,
        };

        if (hasError) {
            return (
                <Alert variant={variant} icon={icon} severity="error" {...restProps} {...slotProps?.alert}>
                    <Message {...slotProps?.message}>
                        {userErrorMessage ? (
                            userErrorMessage
                        ) : (
                            <FormattedMessage id="dextinity.error.abstractErrorMessage" defaultMessage="An error has occurred" />
                        )}
                    </Message>

                    {process.env.NODE_ENV === "development" && (
                        <ExceptionDetails
                            onToggle={(e) => {
                                const showDetails = e.currentTarget.hasAttribute("open");
                                this.setState((prev) => ({ ...prev, showDetails }));
                            }}
                            {...slotProps?.exceptionDetails}
                        >
                            <ExceptionSummary {...slotProps?.exceptionSummary}>
                                <ExceptionSummaryIconOpen ownerState={ownerState} {...slotProps?.exceptionSummaryIconOpened}>
                                    {toggleDetailsOpenedIcon}
                                </ExceptionSummaryIconOpen>
                                <ExceptionSummaryIconClosed ownerState={ownerState} {...slotProps?.exceptionSummaryIconClosed}>
                                    {toggleDetailsClosedIcon}
                                </ExceptionSummaryIconClosed>
                                <ExceptionSummaryTitle {...slotProps?.exceptionSummaryTitle}>{String(error)}</ExceptionSummaryTitle>
                            </ExceptionSummary>
                            <ExceptionStackTrace {...slotProps?.exceptionStackTrace}>{errorInfo?.componentStack}</ExceptionStackTrace>
                        </ExceptionDetails>
                    )}
                </Alert>
            );
        }
        return <>{children}</>;
    }
}

declare module "@mui/material/styles" {
    interface ComponentNameToClassKey {
        DextinityAdminErrorBoundary: ErrorBoundaryClassKey;
    }

    interface ComponentsPropsList {
        DextinityAdminErrorBoundary: ErrorBoundaryProps;
    }

    interface Components {
        DextinityAdminErrorBoundary?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminErrorBoundary"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminErrorBoundary"];
        };
    }
}
