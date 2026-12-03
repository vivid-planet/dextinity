import path from "node:path";

import type { ComponentManifest, Manifests } from "storybook/internal/types";

import { type SlotDefinition, slotTextOf } from "../src/storybook/docs/slotDefinition";
import { componentOverrideApiOf } from "./componentOverrideApi";

/**
 * Adds the slots that each component's docs page lists to its description in the components manifest. The MCP server gives that
 * description to agents.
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
    const slots = componentOverrideApiOf(path.resolve(component.path))?.slots ?? [];
    if (slots.length === 0) {
        return component;
    }
    const slotsMarkdown = ["## Slots", "", ...slots.map(slotListItem)].join("\n");
    return {
        ...component,
        description: component.description ? `${component.description}\n\n${slotsMarkdown}` : slotsMarkdown,
        summary: component.summary ?? component.description ?? "",
    };
}

function slotListItem(slot: SlotDefinition) {
    const facts = [slot.element && `element ${slot.element}`, slot.replaceable && "replaceable with `slots`"].filter(Boolean);
    const nameWithFacts = facts.length > 0 ? `\`${slot.name}\` (${facts.join(", ")})` : `\`${slot.name}\``;
    const text = slotTextOf(slot);
    return text ? `- ${nameWithFacts}: ${text}` : `- ${nameWithFacts}`;
}
