import { MainContent, MasterLayout } from "@dextinity/admin";
import { Typography } from "@mui/material";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

import { CurrentUserContext, type CurrentUserInterface } from "../../../userPermissions/hooks/currentUser";
import { Header } from "../Header";
import { UserHeaderItem } from "../UserHeaderItem";

type Story = StoryObj<typeof UserHeaderItem>;

const EmptyMenu = () => null;

const renderInMasterLayout: Decorator = (Story) => (
    <MasterLayout headerComponent={Story} menuComponent={EmptyMenu}>
        <MainContent>
            <Typography>Page content</Typography>
        </MainContent>
    </MasterLayout>
);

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

const withCurrentUser =
    (currentUser: CurrentUserInterface): Decorator =>
    (Story) => (
        <CurrentUserContext.Provider value={{ currentUser, isAllowed: () => true }}>
            <Story />
        </CurrentUserContext.Provider>
    );

const config: Meta<typeof UserHeaderItem> = {
    component: UserHeaderItem,
    title: "common/header/UserHeaderItem",
    decorators: [renderInMasterLayout],
    render: () => (
        <Header>
            <UserHeaderItem />
        </Header>
    ),
};

export default config;

export const Default: Story = {
    decorators: [withCurrentUser(user)],
};

/** While impersonating, the avatar and the menu show who the user acts as, and the menu offers the way back to their own account. */
export const Impersonating: Story = {
    decorators: [withCurrentUser(impersonatedUser)],
};
