import {
    type AnyEntity,
    ChangeSet,
    ChangeSetType,
    type Collection,
    type EntityClass,
    EntityManager,
    type EntityMetadata,
    type EntityProperty,
    type EventArgs,
    type EventSubscriber,
    type FilterQuery,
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
// reference is visible without copying the referenced entity. Hidden relations are left out, like hidden properties in
// `toObject()`.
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
        const loggedChangeSets = args.uow.getChangeSets().filter((changeSet) => isLogged(changeSet.entity));
        for (const changeSet of loggedChangeSets.filter((changeSet) => changeSet.type !== ChangeSetType.CREATE)) {
            await this.addLog(args, changeSet);
        }

        // A change of a many-to-many selection is stored in the pivot table only, so its owner has no change set.
        const loggedEntities = new Set(loggedChangeSets.map((changeSet) => changeSet.entity));
        for (const collection of args.uow.getCollectionUpdates()) {
            const owner = collection.owner;
            if (!isLoggedManyToMany(collection.property) || !isLogged(owner) || loggedEntities.has(owner)) {
                continue;
            }
            loggedEntities.add(owner);
            const metadata = args.em.getMetadata(owner.constructor as EntityClass<AnyEntity>);
            await this.addLog(args, new ChangeSet<AnyEntity>(owner, ChangeSetType.UPDATE, {}, metadata));
        }
    }

    private async addLog(args: FlushEventArgs, changeSet: ChangeSet<AnyEntity>): Promise<void> {
        const actionLog = await this.createLog(changeSet, args.em as EntityManager<PostgreSqlDriver>);
        if (!actionLog) {
            return;
        }
        args.uow.computeChangeSet(actionLog, ChangeSetType.CREATE);
        args.uow.recomputeSingleChangeSet(actionLog);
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
            ...(await this.getSelectedPrimaryKeys(changeSet.entity, entityMetadata, entityManager)),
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

    // The snapshot holds the sorted primary keys of the entities selected in each owned many-to-many collection that
    // isn't hidden.
    private async getSelectedPrimaryKeys(
        entity: AnyEntity,
        entityMetadata: EntityMetadata<AnyEntity>,
        entityManager: EntityManager<PostgreSqlDriver>,
    ): Promise<Record<string, unknown>> {
        const relations = entityMetadata.relations.filter(isLoggedManyToMany);
        const relationNamesToLoad = relations.filter((relation) => keepsStoredSelection(entity[relation.name])).map((relation) => relation.name);
        const storedEntity =
            relationNamesToLoad.length > 0
                ? await entityManager
                      // Outside the open transaction, the query would wait for a second connection and miss uncommitted changes.
                      .fork({ keepTransactionContext: true })
                      .findOne(entityMetadata.class, wrap(entity, true).getPrimaryKey() as FilterQuery<AnyEntity>, {
                          populate: relationNamesToLoad as never,
                      })
                : null;

        const selectedPrimaryKeys: Record<string, unknown> = {};
        for (const relation of relations) {
            const storedCollection: Collection<AnyEntity> | undefined = relationNamesToLoad.includes(relation.name)
                ? storedEntity?.[relation.name]
                : undefined;
            const collection: Collection<AnyEntity> | undefined = entity[relation.name];
            const primaryKeys = [...(storedCollection?.getItems(false) ?? []), ...(collection?.getItems(false) ?? [])]
                // An entity created in the same flush has no primary key yet if the database generates it.
                .filter((item) => wrap(item, true).hasPrimaryKey())
                .map((item) => String(wrap(item, true).getPrimaryKey(true)));
            selectedPrimaryKeys[relation.name] = [...new Set(primaryKeys)].sort();
        }
        return selectedPrimaryKeys;
    }
}

// Whether the flush keeps all stored items of the collection, so that they have to be loaded for the snapshot.
function keepsStoredSelection(collection: unknown): boolean {
    // An entity that is only a reference has no collection at all.
    if (!Utils.isCollection(collection)) {
        return true;
    }
    // Items can be added to a collection that isn't loaded, but not removed from it.
    if (!collection.isInitialized()) {
        return true;
    }
    // MikroORM ignores an empty selection that is set on a collection that isn't loaded: it marks the collection as
    // initialized, but not as dirty, and stores no change.
    return collection.getSnapshot() === undefined && !collection.isDirty();
}

function isLoggedManyToMany(relation: EntityProperty): boolean {
    return relation.kind === ReferenceKind.MANY_TO_MANY && relation.owner && !relation.hidden;
}
