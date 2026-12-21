export interface User {
    id: string;
    name: string;
    email: string;
    /**
     * Whether the identity provider has verified `email`. `DextinityAuthGuard` rejects the request when this is `false`, because many identity providers let users enter any address without verifying it, and access control often grants permissions by email.
     *
     * Leave it `undefined` if the identity provider doesn't report it.
     */
    emailVerified?: boolean;
}
