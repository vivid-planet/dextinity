import path from "node:path";

import type { ComponentManifest, Manifests } from "storybook/internal/types";

import type { OwnerStateField } from "../src/storybook/docs/ownerStateField";
import { type SlotDefinition, type SlotElement, slotTextOf } from "../src/storybook/docs/slotDefinition";
import { componentOverrideApiOf } from "./componentOverrideApi";

/**
 * Adds the slots and the owner state that each component's docs page lists to its description in the components manifest. The MCP
 * server gives that description to agents.
 */
export function addComponentOverrideApiToManifests(manifests: Manifests | undefined): Manifests | undefined {
    const componentsManifest = manifests?.components;
    if (!componentsManifest) {
        return manifests;
    }
    const components = Object.fromEntries(
        Object.entries(componentsManifest.components).map(([componentId, component]) => [componentId, withOverrideApiInDescription(component)]),
    );
    return { ...manifests, components: { ...componentsManifest, components } };
}

function withOverrideApiInDescription(component: ComponentManifest): ComponentManifest {
    const overrideApi = componentOverrideApiOf(path.resolve(component.path));
    const sections = [
        overrideApi && overrideApi.slots.length > 0 && ["## Slots", "", ...overrideApi.slots.map(slotListItem)].join("\n"),
        overrideApi &&
            overrideApi.ownerState.length > 0 &&
            ["## Owner state", "", ...overrideApi.ownerState.map(ownerStateListItem)].join("\n"),
    ].filter((section) => typeof section === "string");
    if (sections.length === 0) {
        return component;
    }
    return {
        ...component,
        description: [component.description, ...sections].filter(Boolean).join("\n\n"),
        summary: component.summary ?? component.description ?? "",
    };
}

function slotListItem(slot: SlotDefinition) {
    const nameWithFacts = slot.element ? `\`${slot.name}\` (${elementTextOf(slot.element)})` : `\`${slot.name}\``;
    const text = slotTextOf(slot);
    return text ? `- ${nameWithFacts}: ${text}` : `- ${nameWithFacts}`;
}

function elementTextOf(element: SlotElement) {
    switch (element.kind) {
        case "htmlElement":
            return `element \`${element.name}\``;
        case "component":
            return element.docsId ? `component \`${element.name}\`, docs ID \`${element.docsId}\`` : `component \`${element.name}\``;
        case "baseUiPart":
            return `Base UI part \`${element.name}\`, ${element.docsUrl}`;
        case "text":
            return `element ${element.markdown}`;
    }
}

function ownerStateListItem({ name, type, description, from }: OwnerStateField) {
    const nameWithType = `\`${name}\` (\`${type}\`)`;
    const fromNote = from && (from.docsId ? `From \`${from.component}\` (docs ID \`${from.docsId}\`).` : `From \`${from.component}\`.`);
    const text = [description, fromNote].filter(Boolean).join(" ");
    return text ? `- ${nameWithType}: ${text}` : `- ${nameWithType}`;
}
