import { Card, CardContent, Typography } from "@mui/material";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Redirect, Route, type RouteComponentProps, Switch } from "react-router";
import { Link } from "react-router-dom";

import { Alert } from "../../../alert/Alert";
import { MainNavigationItemRouterLink } from "../../../mui/mainNavigation/ItemRouterLink";
import { MainNavigation } from "../../../mui/mainNavigation/MainNavigation";
import { MasterLayout } from "../../../mui/MasterLayout";
import { RouteWithErrorBoundary } from "../RouteWithErrorBoundary";

const ViewWithNoError = () => {
    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h5" gutterBottom>
                    View with No Error
                </Typography>
                <Alert severity="info">
                    <Typography>Use the RouteWithErrorBoundary component to create a boundary for app routes.</Typography>
                    <Typography>Try to click on the second route (Error Route) to display a route which throws an error.</Typography>
                </Alert>
            </CardContent>
        </Card>
    );
};

const ViewWithError = () => {
    throw new Error("Some error occurred");
    return (
        <div>
            <Typography>Error</Typography>
        </div>
    );
};

function MasterMenu() {
    return (
        <MainNavigation>
            <MainNavigationItemRouterLink primary="No Error Route" to="/no-error-route" />
            <MainNavigationItemRouterLink primary="Error Route" to="/error-route" />
        </MainNavigation>
    );
}

const meta: Meta = {
    title: "components/error/RouteWithErrorBoundary",
};

export default meta;

type Story = StoryObj;

export const _RouteWithErrorBoundary: Story = {
    render: () => {
        return (
            <MasterLayout menuComponent={MasterMenu}>
                <Switch>
                    <RouteWithErrorBoundary path="/no-error-route" component={ViewWithNoError} />
                    <RouteWithErrorBoundary path="/error-route" component={ViewWithError} />
                    <Route exact path="/">
                        <Redirect to="/no-error-route" />
                    </Route>
                </Switch>
            </MasterLayout>
        );
    },

    name: "RouteWithErrorBoundary",
};

const ProductsGrid = () => {
    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h5" gutterBottom>
                    Products
                </Typography>
                <Alert severity="info">
                    <Typography>Open the broken product to make the page throw.</Typography>
                    <Typography>Then click on &quot;Products&quot; in the menu to navigate back to the grid within the same route.</Typography>
                </Alert>
                <ul>
                    <li>
                        <Link to="/products/working">Working product</Link>
                    </li>
                    <li>
                        <Link to="/products/broken">Broken product</Link>
                    </li>
                </ul>
            </CardContent>
        </Card>
    );
};

const ProductDetail = ({ match }: RouteComponentProps<{ id: string }>) => {
    if (match.params.id === "broken") {
        throw new Error("Failed to load product");
    }
    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h5">Product {match.params.id}</Typography>
            </CardContent>
        </Card>
    );
};

const ProductsPage = () => {
    return (
        <Switch>
            <Route exact path="/products" component={ProductsGrid} />
            <Route path="/products/:id" component={ProductDetail} />
        </Switch>
    );
};

const Dashboard = () => {
    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h5">Dashboard</Typography>
            </CardContent>
        </Card>
    );
};

function ProductsMasterMenu() {
    return (
        <MainNavigation>
            <MainNavigationItemRouterLink primary="Dashboard" to="/dashboard" />
            <MainNavigationItemRouterLink primary="Products" to="/products" />
        </MainNavigation>
    );
}

export const NavigateWithinRoute: Story = {
    render: () => {
        return (
            <MasterLayout menuComponent={ProductsMasterMenu}>
                <Switch>
                    <RouteWithErrorBoundary path="/dashboard" component={Dashboard} />
                    <RouteWithErrorBoundary path="/products" component={ProductsPage} />
                    <Route exact path="/">
                        <Redirect to="/products" />
                    </Route>
                </Switch>
            </MasterLayout>
        );
    },
};
