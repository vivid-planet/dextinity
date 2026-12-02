import { type DynamicModule, Module } from "@nestjs/common";

import { AI_HUB_PROXY_CONFIG, type AiHubProxyConfig } from "./ai-hub-proxy.config.js";
import { AiHubProxyController } from "./ai-hub-proxy.controller.js";

/**
 * Serves a proxy at `/ai-hub` for the chat web component of the Dextinity AI Hub, which keeps the widget's secret key on
 * the server and sets the ID of the authenticated user wherever the AI Hub reads one. Users need the `aiMode` permission.
 *
 * The app has to accept JSON bodies of up to 10 MB below the proxy, because the chat sends the whole conversation with
 * every message, and mustn't read its `multipart/form-data` bodies, which the proxy pipes through unread.
 */
@Module({})
export class AiHubProxyModule {
    static register(config: AiHubProxyConfig): DynamicModule {
        return {
            module: AiHubProxyModule,
            controllers: [AiHubProxyController],
            providers: [{ provide: AI_HUB_PROXY_CONFIG, useValue: config }],
        };
    }
}
