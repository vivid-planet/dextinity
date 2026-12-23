import { Entity, ManyToOne, PrimaryKey, Property, ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import {
    type AnyEntity,
    BaseEntity,
    ChangeSet,
    ChangeSetType,
    defineConfig,
    type EntityManager,
    type EntityMetadata,
    type EventArgs,
    type FlushEventArgs,
    MikroORM,
    type Ref,
} from "@mikro-orm/postgresql";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { UserStorageService } from "../user-permissions/user-storage.service.js";
import { ActionLogs } from "./action-logs.decorator.js";
import type { ActionLogsService } from "./action-logs.service.js";
import { ActionLogsSubscriber } from "./action-logs.subscriber.js";
import { ActionLogType } from "./dto/action-log-type.enum.js";
import { ActionLog } from "./entities/action-log.entity.js";

const PARENT_ID = "11111111-1111-1111-1111-111111111111";
const ITEM_ID = "22222222-2222-2222-2222-222222222222";

@Entity()
class Parent extends BaseEntity {
    @PrimaryKey({ type: "uuid" })
    id: string;
}

@Entity()
@ActionLogs()
class Item extends BaseEntity {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @Property({ columnType: "text" })
    name: string;

    @ManyToOne(() => Parent, { ref: true })
    parent: Ref<Parent>;
}

@Entity()
@ActionLogs()
class HiddenParentItem extends BaseEntity {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @ManyToOne(() => Parent, { ref: true, hidden: true })
    parent: Ref<Parent>;
}

@Entity()
@ActionLogs()
class GeneratedIdItem extends BaseEntity {
    @PrimaryKey({ autoincrement: true })
    id: number;

    @Property({ columnType: "text" })
    name: string;
}

function createChangeSet(entityManager: EntityManager, entity: AnyEntity, type: ChangeSetType): ChangeSet<AnyEntity> {
    return new ChangeSet<AnyEntity>(entity, type, {}, entityManager.getMetadata(entity.constructor) as EntityMetadata<AnyEntity>);
}

function createAfterCreateArgs(entityManager: EntityManager, entity: AnyEntity): EventArgs<AnyEntity> {
    const changeSet = createChangeSet(entityManager, entity, ChangeSetType.CREATE);
    return { em: entityManager, entity, meta: changeSet.meta, changeSet };
}

describe("ActionLogsSubscriber", () => {
    let orm: MikroORM;
    let entityManager: EntityManager;
    let subscriber: ActionLogsSubscriber;

    beforeAll(async () => {
        orm = await MikroORM.init(
            defineConfig({
                metadataProvider: ReflectMetadataProvider,
                dbName: "test-db",
                entities: [ActionLog, Parent, Item, HiddenParentItem, GeneratedIdItem],
            }),
        );
        entityManager = orm.em.fork();
        subscriber = new ActionLogsSubscriber(
            orm.em as never,
            { getScopeFromEntity: async () => null } as unknown as ActionLogsService,
            { has: () => true, get: () => "system-user" } as unknown as UserStorageService,
        );
    });

    afterAll(async () => {
        await orm.close();
    });

    // Without a snapshot, a deleted entity without an earlier logged version could only be shown by its ID.
    it("stores the last state when an entity without an earlier logged version is deleted", async () => {
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Last name", parent: entityManager.getReference(Parent, PARENT_ID) });
        const changeSet = new ChangeSet<AnyEntity>(item, ChangeSetType.DELETE, {}, entityManager.getMetadata(Item) as EntityMetadata<AnyEntity>);

        const actionLog = await subscriber.createLog(changeSet, entityManager);

        expect(actionLog?.type).toBe(ActionLogType.deleted);
        expect(actionLog?.snapshot).toMatchObject({ id: ITEM_ID, name: "Last name", parent: PARENT_ID });
    });

    it("leaves the ID of a hidden relation out of the snapshot", async () => {
        const item = entityManager.create(HiddenParentItem, { id: ITEM_ID, parent: entityManager.getReference(Parent, PARENT_ID) });

        const actionLog = await subscriber.createLog(createChangeSet(entityManager, item, ChangeSetType.UPDATE), entityManager);

        expect(actionLog?.snapshot).toEqual({ id: ITEM_ID });
    });

    // The subscriber is registered with the global entity manager, which can't be used outside a request context,
    // for instance when a script flushes a fork of it.
    it("creates the entry with the entity manager that is flushed", async () => {
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Name", parent: entityManager.getReference(Parent, PARENT_ID) });
        const changeSet = new ChangeSet<AnyEntity>(item, ChangeSetType.UPDATE, {}, entityManager.getMetadata(Item) as EntityMetadata<AnyEntity>);

        await expect(subscriber.createLog(changeSet, entityManager)).resolves.toBeInstanceOf(ActionLog);
    });

    describe("a created entity", () => {
        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("isn't logged in onFlush, because the database may not have generated its primary key yet", async () => {
            const item = entityManager.create(GeneratedIdItem, { name: "Name" });
            const uow = {
                getChangeSets: () => [createChangeSet(entityManager, item, ChangeSetType.CREATE)],
                getCollectionUpdates: () => [],
                computeChangeSet: vi.fn(),
                recomputeSingleChangeSet: vi.fn(),
            };

            await subscriber.onFlush({ em: entityManager, uow } as unknown as FlushEventArgs);

            expect(uow.computeChangeSet).not.toHaveBeenCalled();
        });

        it("is logged after its insert with the primary key that the database generated", async () => {
            const item = entityManager.create(GeneratedIdItem, { name: "Name" });
            item.id = 42;
            const insert = vi.spyOn(entityManager, "insert").mockResolvedValue(undefined as never);

            await subscriber.afterCreate(createAfterCreateArgs(entityManager, item));

            expect(insert).toHaveBeenCalledWith(
                expect.objectContaining({
                    entityName: "GeneratedIdItem",
                    entityId: "42",
                    type: ActionLogType.created,
                    snapshot: { id: 42, name: "Name" },
                }),
            );
        });

        it("isn't logged when its entity has no @ActionLogs()", async () => {
            const parent = entityManager.create(Parent, { id: PARENT_ID });
            const insert = vi.spyOn(entityManager, "insert").mockResolvedValue(undefined as never);

            await subscriber.afterCreate(createAfterCreateArgs(entityManager, parent));

            expect(insert).not.toHaveBeenCalled();
        });
    });

    it("logs an updated entity in onFlush", async () => {
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Name", parent: entityManager.getReference(Parent, PARENT_ID) });
        const uow = {
            getChangeSets: () => [createChangeSet(entityManager, item, ChangeSetType.UPDATE)],
            getCollectionUpdates: () => [],
            computeChangeSet: vi.fn(),
            recomputeSingleChangeSet: vi.fn(),
        };

        await subscriber.onFlush({ em: entityManager, uow } as unknown as FlushEventArgs);

        expect(uow.computeChangeSet).toHaveBeenCalledWith(expect.objectContaining({ entityId: ITEM_ID }), ChangeSetType.CREATE);
    });
});
