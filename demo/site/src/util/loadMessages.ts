import { readFile } from "fs/promises";
import type { ResolvedIntlConfig } from "react-intl";

type Messages = Extract<ResolvedIntlConfig["messages"], Record<string, unknown[]>>;

const messagesCache: Record<string, Messages> = {};

async function readMessages(path: string): Promise<Messages> {
    return JSON.parse(await readFile(path, "utf8"));
}

export async function loadMessages(language: string) {
    if (messagesCache[language]) {
        return messagesCache[language];
    }
    const [dextinityMessages, demoMessages] = await Promise.all([
        readMessages(`./lang-compiled/dextinity-lang/${language}.json`),
        readMessages(`./lang-compiled/dextinity-demo-lang-site/${language}.json`),
    ]);
    // dextinity-lang also contains the texts of the admin packages, which would only increase the size of the page
    const uiMessages = Object.fromEntries(Object.entries(dextinityMessages).filter(([id]) => id.startsWith("dextinity.ui.")));
    const messages = { ...uiMessages, ...demoMessages };
    messagesCache[language] = messages;
    return messages;
}
