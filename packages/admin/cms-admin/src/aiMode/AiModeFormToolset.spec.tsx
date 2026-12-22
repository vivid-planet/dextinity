import { useState } from "react";
import { Form } from "react-final-form";
import { cleanup, fireEvent, render, screen } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AiModeFormToolset } from "./AiModeFormToolset";
import { AiModeToolsetsProvider, type AiModeToolsetsStore, useAiModeToolsetsStore } from "./AiModeToolsets";

vi.mock("../blocks/context/useBlockContext", () => ({ useBlockContext: () => ({}) }));
vi.mock("../contentScope/Provider", () => ({ useContentScope: () => ({ scope: {} }) }));

let store: AiModeToolsetsStore;

function StoreReader() {
    store = useAiModeToolsetsStore();
    return null;
}

function NewsForms({ id }: { id?: string }) {
    const [formKey, setFormKey] = useState(0);

    return (
        <>
            <Form key={formKey} onSubmit={() => undefined}>
                {() => (
                    <AiModeFormToolset
                        entityName="news"
                        entityLabel="news article"
                        id={id}
                        fields={[{ name: "title", label: "Title", type: "text" }]}
                    />
                )}
            </Form>
            <button onClick={() => setFormKey((key) => key + 1)}>Open the form again</button>
        </>
    );
}

function renderNewsForms(id?: string) {
    render(
        <AiModeToolsetsProvider>
            <StoreReader />
            <NewsForms id={id} />
        </AiModeToolsetsProvider>,
    );
}

const getTargetId = () => store.getToolRegistration("set_news_form_values")?.toolset.targetId;

describe("AiModeFormToolset", () => {
    afterEach(cleanup);

    it("targets the entity of the form", () => {
        renderNewsForms("news-1");

        expect(getTargetId()).toBe("news-1");
    });

    it("gives every form for a new entity a target of its own", () => {
        renderNewsForms();
        const firstTargetId = getTargetId();

        fireEvent.click(screen.getByRole("button", { name: "Open the form again" }));

        expect(firstTargetId).toMatch(/^new-/);
        expect(getTargetId()).toMatch(/^new-/);
        expect(getTargetId()).not.toBe(firstTargetId);
    });
});
