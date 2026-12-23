import { type ExecutionContext, UnauthorizedException } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import { describe, expect, it, vi } from "vitest";

import type { User } from "../../user-permissions/interfaces/user";
import type { UserPermissionsService } from "../../user-permissions/user-permissions.service";
import type { AuthenticateUserResult, AuthServiceInterface } from "../util/auth-service.interface";
import { DextinityAuthGuard } from "./dextinity.guard";

describe("DextinityAuthGuard", () => {
    const user: User = { id: "user-1", name: "John Doe", email: "john@example.com" };

    function buildGuard(result: AuthenticateUserResult) {
        const request = { headers: {} } as Record<string, unknown>;
        const context = {
            getType: () => "http",
            getHandler: () => undefined,
            getClass: () => class {},
            switchToHttp: () => ({ getRequest: () => request }),
        } as unknown as ExecutionContext;
        const reflector = { getAllAndOverride: vi.fn() } as unknown as Reflector;
        const userService = { getUserForLogin: vi.fn(async (id: string) => ({ ...user, id, emailVerified: false })) };
        const service = {
            getUserService: () => userService,
            createCurrentUser: vi.fn(async (currentUser: User) => currentUser),
        } as unknown as UserPermissionsService;
        const authService: AuthServiceInterface = { authenticateUser: vi.fn(async () => result) };

        return { guard: new DextinityAuthGuard(reflector, service, [authService]), context, request };
    }

    it.each([[undefined], [true]])("accepts a user whose emailVerified is %s", async (emailVerified) => {
        const { guard, context, request } = buildGuard({ user: { ...user, emailVerified } });

        await expect(guard.canActivate(context)).resolves.toBe(true);
        expect(request.user).toEqual({ ...user, emailVerified });
    });

    it("rejects a user from the auth service whose email is not verified", async () => {
        const { guard, context } = buildGuard({ user: { ...user, emailVerified: false } });

        await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });

    it("rejects a user from the User Service whose email is not verified", async () => {
        const { guard, context } = buildGuard({ userId: "user-1" });

        await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    });
});
