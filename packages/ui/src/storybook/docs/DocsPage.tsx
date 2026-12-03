import { Controls, Description, Heading, Markdown, Primary, Stories, Subtitle, Title, useOf } from "@storybook/addon-docs/blocks";

import { isOwnerStateFieldList, ownerStateIntroductionOf } from "./ownerStateField";
import { OwnerStateTable } from "./OwnerStateTable";
import type { TokenDefinition } from "./parseTokens";
import { isSlotDefinitionList } from "./slotDefinition";
import { SlotTable } from "./SlotTable";
import { TokenTable } from "./TokenTable";

function isTokenDefinitionList(value: unknown): value is TokenDefinition[] {
    return (
        Array.isArray(value) &&
        value.every(
            (token) =>
                typeof token === "object" &&
                token !== null &&
                "name" in token &&
                typeof token.name === "string" &&
                "definition" in token &&
                typeof token.definition === "string",
        )
    );
}

function ComponentSlots() {
    const resolvedOf = useOf("meta", ["meta"]);
    const slots: unknown = resolvedOf.type === "meta" ? resolvedOf.preparedMeta.parameters.componentSlots : undefined;

    if (!isSlotDefinitionList(slots) || slots.length === 0) {
        return null;
    }

    return (
        <>
            <Heading>Slots</Heading>
            <SlotTable slots={slots} />
        </>
    );
}

function ComponentOwnerState() {
    const resolvedOf = useOf("meta", ["meta"]);
    const parameters = resolvedOf.type === "meta" ? resolvedOf.preparedMeta.parameters : {};
    const fields: unknown = parameters.componentOwnerState;
    const slots: unknown = parameters.componentSlots;

    if (!isOwnerStateFieldList(fields) || fields.length === 0) {
        return null;
    }

    return (
        <>
            <Heading>Owner state</Heading>
            <Markdown>{ownerStateIntroductionOf(isSlotDefinitionList(slots) ? slots : [])}</Markdown>
            <OwnerStateTable fields={fields} />
        </>
    );
}

function ComponentTokens() {
    const resolvedOf = useOf("meta", ["meta"]);
    const tokens: unknown = resolvedOf.type === "meta" ? resolvedOf.preparedMeta.parameters.componentTokens : undefined;

    if (!isTokenDefinitionList(tokens) || tokens.length === 0) {
        return null;
    }

    return (
        <>
            <Heading>Tokens</Heading>
            <TokenTable tokens={tokens} />
        </>
    );
}

/**
 * The autodocs page: description, the default story with its props and the component's slots and owner state (from
 * `parameters.componentSlots` and `parameters.componentOwnerState`, which `componentOverrideApiPlugin` adds), the other stories, and at the very bottom the tokens that the component reads (from
 * `parameters.componentTokens`, which `componentTokensPlugin` adds).
 */
export function DocsPage() {
    return (
        <>
            <Title />
            <Subtitle />
            <Description />
            <Primary />
            <Heading>Props</Heading>
            <Controls />
            <ComponentSlots />
            <ComponentOwnerState />
            <Stories includePrimary={false} />
            <ComponentTokens />
        </>
    );
}
