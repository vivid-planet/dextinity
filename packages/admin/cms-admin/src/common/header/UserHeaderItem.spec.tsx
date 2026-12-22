import { MockedProvider } from "@apollo/client/testing/react";
import { cleanup, fireEvent, render, screen } from "test-utils";
import { afterEach, describe, expect, it } from "vitest";

import { DextinityConfigProvider } from "../../config/DextinityConfigContext";
import { CurrentUserContext, type CurrentUserInterface } from "../../userPermissions/hooks/currentUser";
import { UserHeaderItem } from "./UserHeaderItem";

const user: CurrentUserInterface = {
    id: "1",
    name: "Max Muster",
    email: "max.muster@example.com",
    impersonated: false,
    authenticatedUser: null,
    permissions: [],
    allowedContentScopes: [],
};

const impersonatedUser: CurrentUserInterface = {
    ...user,
    id: "2",
    name: "Alexis Langworth",
    email: "alexis.langworth@example.com",
    impersonated: true,
    authenticatedUser: { name: user.name, email: user.email },
};

function renderUserHeaderItem(currentUser: CurrentUserInterface) {
    render(
        <MockedProvider>
            <DextinityConfigProvider graphQLApiUrl="/graphql" apiUrl="" adminUrl="">
                <CurrentUserContext.Provider value={{ currentUser, isAllowed: () => true }}>
                    <UserHeaderItem />
                </CurrentUserContext.Provider>
            </DextinityConfigProvider>
        </MockedProvider>,
    );
}

describe("UserHeaderItem", () => {
    afterEach(cleanup);

    it("shows both identities and the way back while impersonating", () => {
        renderUserHeaderItem(impersonatedUser);

        fireEvent.click(screen.getByRole("button", { name: "Impersonating Alexis Langworth" }));

        expect(screen.getByText("max.muster@example.com")).toBeInTheDocument();
        expect(screen.getByText("alexis.langworth@example.com")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Stop Impersonation" })).toBeInTheDocument();
    });

    it("doesn't mention impersonation when the user acts as themselves", () => {
        renderUserHeaderItem(user);

        fireEvent.click(screen.getByRole("button", { name: "Max Muster" }));

        expect(screen.queryByText("Currently impersonating")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Stop Impersonation" })).not.toBeInTheDocument();
    });
});
