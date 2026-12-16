import { useState } from "react";
import { useForm, useFormState } from "react-final-form";
import { v4 as uuid } from "uuid";

import { useBlocksConfig } from "../blocks/config/BlocksConfigContext";
import { useBlockContext } from "../blocks/context/useBlockContext";
import { useContentScope } from "../contentScope/Provider";
import { useAiModeToolset } from "./AiModeToolsets";
import { type AiModeFormField, createFormTools, getAiModeFormToolsetId } from "./formTools";

type AiModeFormToolsetProps = {
    /** Names the toolset and the tools, in snake case, e.g. "news" or "product_variant". */
    entityName: string;
    /** Names the entity for the agent, e.g. "news article". */
    entityLabel: string;
    /** The ID of the entity being edited; none for the form that creates one. */
    id?: string;
    fields: AiModeFormField[];
};

/**
 * Lets the AI Mode read and fill in the form it is rendered in, a `FinalForm`. A component rather than a hook, so that
 * it can read the form, and so that only it re-renders when the form's `dirty` changes.
 *
 * @experimental
 */
export function AiModeFormToolset({ entityName, entityLabel, id, fields }: AiModeFormToolsetProps) {
    const form = useForm<Record<string, unknown>>();
    const { dirty } = useFormState({ subscription: { dirty: true } });
    const blockContext = useBlockContext();
    const { isBlockSupported } = useBlocksConfig();
    const { scope } = useContentScope();
    // Every form for a new entity has no ID, so an edit made for one of them mustn't run in another one the user opens later.
    const [newEntityTargetId] = useState(() => `new-${uuid()}`);

    useAiModeToolset({
        id: getAiModeFormToolsetId(entityName),
        description: `${
            id ? `The form of the ${entityLabel} with the ID ${id}.` : `The form for a new ${entityLabel}, which is created when the user saves it.`
        } It has only its own fields: read data shown elsewhere, e.g. on another tab, only from a tool that returns it.`,
        context: { id: id ?? null, hasChanges: dirty },
        targetId: id ?? newEntityTargetId,
        tools: createFormTools({
            entityName,
            entityLabel,
            fields,
            form,
            blockContext,
            // As the admin's own block picker, which offers fewer blocks in some content scopes.
            isBlockInsertable: isBlockSupported ? (block) => isBlockSupported(block, scope) : undefined,
        }),
    });

    return null;
}
