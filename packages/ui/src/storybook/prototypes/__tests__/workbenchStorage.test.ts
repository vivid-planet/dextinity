import { afterEach, describe, expect, it } from "vitest";

import type { Prototype } from "../prototypes";
import { addFlowEdge, createPrototypeManifest, storePrototypeManifest } from "../workbenchStorage";

const labels: Record<string, string> = { dashboard: "Dashboard", news: "News", "news/article-1": "Spring campaign" };
const prototype: Prototype = {
    appName: "Website CMS",
    startPageId: "dashboard",
    designedPageIds: ["dashboard", "news/article-1"],
    getPageLabel: (pageId) => labels[pageId],
};

afterEach(() => {
    localStorage.clear();
});

describe("createPrototypeManifest", () => {
    it("lists the designed pages and the section pages above them, as the Workbench reads them", () => {
        expect(createPrototypeManifest("prototypes--cms", prototype)).toEqual({
            id: "prototypes--cms",
            appName: "Website CMS",
            startPageId: "dashboard",
            designedPageIds: ["dashboard", "news/article-1"],
            pages: {
                dashboard: { label: "Dashboard", ancestors: [] },
                "news/article-1": { label: "Spring campaign", ancestors: [{ id: "news", label: "News", pageId: "news" }] },
                news: { label: "News", ancestors: [] },
            },
            templates: [],
        });
    });
});

describe("storePrototypeManifest", () => {
    it("replaces the prototype's own entry and keeps the others", () => {
        localStorage.setItem("dextinity-workbench-prototypes", JSON.stringify([{ id: "other" }, { id: "prototypes--cms", appName: "Old" }]));
        storePrototypeManifest(createPrototypeManifest("prototypes--cms", prototype));
        const stored = JSON.parse(localStorage.getItem("dextinity-workbench-prototypes") ?? "[]") as { id: string; appName?: string }[];
        expect(stored.map(({ id, appName }) => [id, appName])).toEqual([
            ["other", undefined],
            ["prototypes--cms", "Website CMS"],
        ]);
    });
});

describe("addFlowEdge", () => {
    it("records each way once and leaves out staying on a page", () => {
        const edge = { prototypeId: "prototypes--cms", from: "dashboard", to: "news", kind: "navigation" as const };
        addFlowEdge(edge);
        addFlowEdge(edge);
        addFlowEdge({ ...edge, to: "dashboard" });
        expect(JSON.parse(localStorage.getItem("dextinity-ui-workspace-flow-edges") ?? "[]")).toEqual([edge]);
    });
});
