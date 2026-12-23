import {
    type AnyEntity,
    ChangeSet,
    ChangeSetType,
    type EntityClass,
    EntityManager,
    type EntityProperty,
    type EventArgs,
    type EventSubscriber,
    type FlushEventArgs,
    PostgreSqlDriver,
    raw,
    Reference,
    ReferenceKind,
    Utils,
    wrap,
} from "@mikro-orm/postgresql";
import { Injectable, Logger } from "@nestjs/common";

import { UserStorageService } from "../user-permissions/user-storage.service.js";
import { ACTION_LOGS_METADATA_KEY, type ActionLogMetadata } from "./action-logs.decorator.js";
import { ActionLogsService } from "./action-logs.service.js";
import { ActionLog } from "./entities/action-log.entity.js";
import { getActionLogType } from "./get-action-log-type.js";
import { getActionLogUserId, unknownUserId } from "./get-action-log-user-id.js";

// The snapshot holds the primary key of a referenced entity instead of the entity itself, so that a change of the
// reference is visible without copying the referenced entity. Collections are left out, and so are hidden relations,
// like hidden properties in `toObject()`.
function getReferencedPrimaryKeys(entity: AnyEntity, relations: EntityProperty[]): Record<string, unknown> {
    const referencedPrimaryKeys: Record<string, unknown> = {};
    for (const relation of relations.filter((relation) => !relation.hidden)) {
        if (relation.kind === ReferenceKind.MANY_TO_ONE || (relation.kind === ReferenceKind.ONE_TO_ONE && relation.owner)) {
            const referencedValue = Reference.unwrapReference(entity[relation.name]);
            if (Utils.isEntity(referencedValue)) {
                referencedPrimaryKeys[relation.name] = wrap(referencedValue, true).getPrimaryKey(true);
            } else if (typeof referencedValue === "bigint") {
                // With `mapToPk`, the property holds the primary key itself. A native BigInt can't be written to jsonb.
                referencedPrimaryKeys[relation.name] = referencedValue.toString();
            } else {
                referencedPrimaryKeys[relation.name] = referencedValue ?? null;
            }
        }
    }
    return referencedPrimaryKeys;
}

function isLogged(entity: AnyEntity): boolean {
    return Reflect.hasOwnMetadata(ACTION_LOGS_METADATA_KEY, entity.constructor.prototype);
}

@Injectable()
export class ActionLogsSubscriber implements EventSubscriber {
    private readonly logger = new Logger(ActionLogsSubscriber.name);

    constructor(
        entityManager: EntityManager<PostgreSqlDriver>,
        private readonly service: ActionLogsService,
        private readonly userStorageService: UserStorageService,
    ) {
        entityManager.getEventManager().registerSubscriber(this);
    }

    async onFlush(args: FlushEventArgs): Promise<void> {
        const changeSets = args.uow.getChangeSets();
        for (const changeSet of changeSets.filter((changeSet) => changeSet.type !== ChangeSetType.CREATE && isLogged(changeSet.entity))) {
            const actionLog = await this.createLog(changeSet, args.em as EntityManager<PostgreSqlDriver>);
            if (!actionLog) {
                continue;
            }
            args.uow.computeChangeSet(actionLog, ChangeSetType.CREATE);
            args.uow.recomputeSingleChangeSet(actionLog);
        }
    }

    // A created entity is logged after its insert, because the database may generate its primary key. The insert
    // still runs in the transaction of the flush.
    async afterCreate(args: EventArgs<AnyEntity>): Promise<void> {
        if (!args.changeSet || !isLogged(args.entity)) {
            return;
        }
        const entityManager = args.em as EntityManager<PostgreSqlDriver>;
        const actionLog = await this.createLog(args.changeSet, entityManager);
        if (actionLog) {
            await entityManager.insert(actionLog);
        }
    }

    async createLog(changeSet: ChangeSet<AnyEntity>, entityManager: EntityManager<PostgreSqlDriver>): Promise<ActionLog | null> {
        const entityName = changeSet.entity.constructor.name;
        const entityMetadata = entityManager.getMetadata(changeSet.entity.constructor as EntityClass<AnyEntity>);
        if (!entityMetadata) {
            return null;
        }

        const actionLogsMetadata: ActionLogMetadata | undefined = Reflect.getMetadata(
            ACTION_LOGS_METADATA_KEY,
            changeSet.entity.constructor.prototype,
        );
        if (!actionLogsMetadata) {
            return null;
        }

        const user = this.userStorageService.has("user") ? this.userStorageService.get("user") : undefined;
        const entityId = String(changeSet.entity[entityMetadata.primaryKeys[0]]);
        if (!user) {
            this.logger.warn(`No user is stored for the change of ${entityName} ${entityId}, it is logged with the user ID "${unknownUserId}"`);
        }
        const scope = await this.service.getScopeFromEntity(changeSet.entity, entityManager);

        // A deletion stores the last state as well, so that a deleted entity can still be named, even without an earlier
        // logged version.
        const ignoreFields = entityMetadata.relations.map((entityProperty) => entityProperty.name);
        const snapshot: AnyEntity = {
            ...wrap(changeSet.entity, true).toObject(ignoreFields),
            ...getReferencedPrimaryKeys(changeSet.entity, entityMetadata.relations),
        };

        return entityManager.create(
            ActionLog,
            {
                userId: getActionLogUserId(user),
                entityName,
                entityId,
                type: getActionLogType(changeSet.type),
                snapshot,
                version: raw(
                    `(${entityManager
                        .createQueryBuilder(ActionLog)
                        .select(raw('COALESCE(MAX("version"), 0) + 1'))
                        .where({
                            entityName,
                            entityId,
                        })
                        .getFormattedQuery()})`,
                ),
                scope,
            },
            { persist: false },
        );
    }
}
