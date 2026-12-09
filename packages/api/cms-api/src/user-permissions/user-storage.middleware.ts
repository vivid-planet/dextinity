import { Injectable, type NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

import { UserStorageService } from "./user-storage.service.js";

@Injectable()
export class UserStorageMiddleware implements NestMiddleware {
    constructor(private readonly userStorageService: UserStorageService) {}

    async use(req: Request, res: Response, next: NextFunction) {
        this.userStorageService.run(() => next());
    }
}
