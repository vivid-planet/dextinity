import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { Typography } from "@mui/material";
import { useState } from "react";

import { Button } from "../../../common/buttons/Button";
import { useErrorDialog } from "../useErrorDialog";
import { errorDialogStoryProviderDecorator } from "./errorDialogProvider.decorator";

export default {
    title: "Docs/Components/Error Handling/Error Dialog",
    decorators: [errorDialogStoryProviderDecorator()],
};

export const ManualErrorDialog = {
    render: () => {
        const Story = () => {
            const errorDialog = useErrorDialog();
            return (
                <div>
                    <Button
                        onClick={() => {
                            errorDialog?.showError({
                                title: "Error",
                                userMessage: "You can close the error dialog by pressing ok",
                                error: "This is an error detail information e.g. stack trace, which is only shown in development mode",
                            });
                        }}
                    >
                        Show Error Dialog
                    </Button>
                </div>
            );
        };
        return <Story />;
    },
};

export const AutomaticErrorOnGraphqlError = {
    render: () => {
        const Story = () => {
            const [brokenQuery, setBrokenQuery] = useState(false);
            const query = brokenQuery
                ? "query FilmsWithUnknownField { allFilms { films { somenotavailablefield } } }"
                : "query Films { allFilms { films { title } } }";
            const { data, error } = useQuery(gql`
                ${query}
            `);
            return (
                <div>
                    <div style={{ backgroundColor: brokenQuery ? "red" : "green" }}>
                        <Typography variant="h4">Current Query: {brokenQuery ? "broken" : "working"}</Typography>
                    </div>
                    <Typography>Query: {query}</Typography>
                    <Button
                        onClick={() => {
                            setBrokenQuery(!brokenQuery);
                        }}
                    >
                        <Typography>Change Query</Typography>
                    </Button>
                    {error ? (
                        <div>
                            <Typography>
                                Error:
                                <br />
                                {JSON.stringify(error)}
                            </Typography>
                        </div>
                    ) : (
                        <div>
                            <Typography>
                                Response:
                                <br />
                                {JSON.stringify(data)}
                            </Typography>
                        </div>
                    )}
                </div>
            );
        };
        return <Story />;
    },
    name: "Automatic Error on Graphql Error",
};
