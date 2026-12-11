import type { AnyEntity } from "@mikro-orm/postgresql";

export const ACTION_LOGS_METADATA_KEY = "actionLogs";

export type ActionLogsOptions<Entity = AnyEntity> = {
    /**
     * Property whose value names an entry's entity in the action log, read from the entry's snapshot.
     * Only used when the `name` of the entity's `@EntityInfo` can't be read from the snapshot, for instance because
     * `@EntityInfo` is given as SQL or its `name` is a path through a relation.
     */
    name?: keyof Entity & string;
};

export type ActionLogMetadata = ActionLogsOptions;

export function ActionLogs<Entity = AnyEntity>(options: ActionLogsOptions<Entity> = {}): ClassDecorator {
    return (entity) => {
        Reflect.defineMetadata(ACTION_LOGS_METADATA_KEY, options, entity.prototype);
    };
}
