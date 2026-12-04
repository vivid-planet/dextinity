import { BrevoContactsService, type SubscribeResponse } from "@dextinity/brevo-api";
import { DisableDextinityGuards, UserPermissionsStorageService } from "@dextinity/cms-api";
import { Body, Controller, Post } from "@nestjs/common";

import { BrevoContactSubscribeInput } from "./dto/brevo-contact-subscribe.input.js";

@Controller("brevo-contacts")
export class BrevoContactSubscribeController {
    constructor(
        private readonly brevoContactsService: BrevoContactsService,
        private readonly userPermissionsStorageService: UserPermissionsStorageService,
    ) {}

    @DisableDextinityGuards()
    @Post(`/subscribe`)
    async subscribe(@Body() data: BrevoContactSubscribeInput): Promise<SubscribeResponse> {
        // Here, the application should add logic to handle reCAPTCHA verification
        // This ensures that the request is coming from a human and not a bot

        // Names the source of the changes in the action log, as no user is signed in.
        this.userPermissionsStorageService.set("user", "subscription-api");

        const { scope, ...input } = data;

        return this.brevoContactsService.subscribeBrevoContact(input, data.scope);
    }
}
