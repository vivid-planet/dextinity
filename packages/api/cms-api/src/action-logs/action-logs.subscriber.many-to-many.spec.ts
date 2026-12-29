import { Entity, ManyToMany, PrimaryKey, Property, ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import {
    type AnyEntity,
    BaseEntity,
    ChangeSet,
    ChangeSetType,
    Collection,
    defineConfig,
    type EntityManager,
    type EntityMetadata,
    type FlushEventArgs,
    MikroORM,
} from "@mikro-orm/postgresql";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { UserStorageService } from "../user-permissions/user-storage.service.js";
import { ActionLogs } from "./action-logs.decorator.js";
import type { ActionLogsService } from "./action-logs.service.js";
import { ActionLogsSubscriber } from "./action-logs.subscriber.js";
import { ActionLogType } from "./dto/action-log-type.enum.js";
import { ActionLog } from "./entities/action-log.entity.js";

const ITEM_ID = "11111111-1111-1111-1111-111111111111";
const TAG_A_ID = "22222222-2222-2222-2222-222222222222";
const TAG_B_ID = "33333333-3333-3333-3333-333333333333";

@Entity()
class Tag extends BaseEntity {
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

    @ManyToMany(() => Tag, undefined, { owner: true })
    tags = new Collection<Tag>(this);

    @ManyToMany(() => Tag, undefined, { owner: true, hidden: true, pivotTable: "ItemHiddenTags" })
    hiddenTags = new Collection<Tag>(this);
}

describe("ActionLogsSubscriber with many-to-many collections", () => {
    let orm: MikroORM;

    beforeAll(async () => {
        orm = await MikroORM.init(
            defineConfig({
                metadataProvider: ReflectMetadataProvider,
                dbName: "test-db",
                entities: [ActionLog, Tag, Item],
            }),
        );
    });

    afterAll(async () => {
        await orm.close();
    });

    function createSubscriber(entityManager: EntityManager): ActionLogsSubscriber {
        return new ActionLogsSubscriber(
            entityManager as never,
            { getScopeFromEntity: async () => null } as unknown as ActionLogsService,
            { has: () => true, get: () => "system-user" } as unknown as UserStorageService,
        );
    }

    function createChangeSet(entityManager: EntityManager, item: Item, type: ChangeSetType): ChangeSet<AnyEntity> {
        return new ChangeSet<AnyEntity>(item, type, {}, entityManager.getMetadata(Item) as EntityMetadata<AnyEntity>);
    }

    function createFlushEventArgs({
        entityManager,
        changeSets,
        collectionUpdates,
    }: {
        entityManager: EntityManager;
        changeSets: ChangeSet<AnyEntity>[];
        collectionUpdates: Collection<AnyEntity>[];
    }) {
        const computeChangeSet = vi.fn();
        const args = {
            em: entityManager,
            uow: {
                getChangeSets: () => changeSets,
                getCollectionUpdates: () => collectionUpdates,
                computeChangeSet,
                recomputeSingleChangeSet: vi.fn(),
            },
        } as unknown as FlushEventArgs;
        return { args, computeChangeSet };
    }

    it("stores the sorted IDs of a loaded selection", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, {
            id: ITEM_ID,
            name: "Item",
            tags: [entityManager.getReference(Tag, TAG_B_ID), entityManager.getReference(Tag, TAG_A_ID)],
        });

        const actionLog = await createSubscriber(entityManager).createLog(createChangeSet(entityManager, item, ChangeSetType.CREATE), entityManager);

        expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_A_ID, TAG_B_ID] });
    });

    it("leaves a hidden selection out of the snapshot", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", hiddenTags: [entityManager.getReference(Tag, TAG_A_ID)] });

        const actionLog = await createSubscriber(entityManager).createLog(createChangeSet(entityManager, item, ChangeSetType.CREATE), entityManager);

        expect(actionLog?.snapshot).not.toHaveProperty("hiddenTags");
    });

    it("logs no update when only a hidden selection changed", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", hiddenTags: [entityManager.getReference(Tag, TAG_A_ID)] });
        const { args, computeChangeSet } = createFlushEventArgs({
            entityManager,
            changeSets: [],
            collectionUpdates: [item.hiddenTags as Collection<AnyEntity>],
        });

        await createSubscriber(entityManager).onFlush(args);

        expect(computeChangeSet).not.toHaveBeenCalled();
    });

    describe("with a stored selection that isn't loaded", () => {
        function mockStoredItem(entityManager: EntityManager) {
            const storedEntityManager = orm.em.fork();
            const storedItem = storedEntityManager.create(Item, {
                id: ITEM_ID,
                name: "Item",
                tags: [storedEntityManager.getReference(Tag, TAG_A_ID)],
            });
            const findOne = vi.fn().mockResolvedValue(storedItem);
            const fork = vi.spyOn(entityManager, "fork").mockReturnValue({ findOne } as never);
            return { findOne, fork };
        }

        function createItemWithUnloadedTags(entityManager: EntityManager): Item {
            const item = entityManager.map(Item, { id: ITEM_ID, name: "Item" });
            expect(item.tags.isInitialized()).toBe(false);
            return item;
        }

        // Leaving the selection out would show it as removed in the comparison.
        it("stores the stored IDs", async () => {
            const entityManager = orm.em.fork();
            const item = entityManager.getReference(Item, ITEM_ID);
            const { findOne } = mockStoredItem(entityManager);

            const actionLog = await createSubscriber(entityManager).createLog(
                createChangeSet(entityManager, item, ChangeSetType.UPDATE),
                entityManager,
            );

            expect(findOne).toHaveBeenCalledWith(Item, ITEM_ID, { populate: ["tags"] });
            expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_A_ID] });
        });

        it("loads the stored IDs in the open transaction", async () => {
            const entityManager = orm.em.fork();
            const item = createItemWithUnloadedTags(entityManager);
            const { fork } = mockStoredItem(entityManager);

            await createSubscriber(entityManager).createLog(createChangeSet(entityManager, item, ChangeSetType.UPDATE), entityManager);

            expect(fork).toHaveBeenCalledWith({ keepTransactionContext: true });
        });

        it("stores an added item together with the stored IDs", async () => {
            const entityManager = orm.em.fork();
            const item = createItemWithUnloadedTags(entityManager);
            item.tags.add(entityManager.getReference(Tag, TAG_B_ID));
            mockStoredItem(entityManager);

            const actionLog = await createSubscriber(entityManager).createLog(
                createChangeSet(entityManager, item, ChangeSetType.UPDATE),
                entityManager,
            );

            expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_A_ID, TAG_B_ID] });
        });

        it("stores only the new IDs when the selection is replaced", async () => {
            const entityManager = orm.em.fork();
            const item = createItemWithUnloadedTags(entityManager);
            item.tags.set([entityManager.getReference(Tag, TAG_B_ID)]);
            mockStoredItem(entityManager);

            const actionLog = await createSubscriber(entityManager).createLog(
                createChangeSet(entityManager, item, ChangeSetType.UPDATE),
                entityManager,
            );

            expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_B_ID] });
        });

        // MikroORM doesn't delete the stored selection in this case.
        it("stores the stored IDs when an empty selection is set", async () => {
            const entityManager = orm.em.fork();
            const item = createItemWithUnloadedTags(entityManager);
            item.tags.set([]);
            mockStoredItem(entityManager);

            const actionLog = await createSubscriber(entityManager).createLog(
                createChangeSet(entityManager, item, ChangeSetType.UPDATE),
                entityManager,
            );

            expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_A_ID] });
        });
    });

    it("leaves out a selected entity that has no ID yet", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", tags: [entityManager.getReference(Tag, TAG_A_ID), new Tag()] });

        const actionLog = await createSubscriber(entityManager).createLog(createChangeSet(entityManager, item, ChangeSetType.CREATE), entityManager);

        expect(actionLog?.snapshot).toMatchObject({ tags: [TAG_A_ID] });
    });

    // MikroORM stores a changed selection in the pivot table only and creates no change set for its owner.
    it("logs an update when only the selection changed", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", tags: [entityManager.getReference(Tag, TAG_A_ID)] });
        const { args, computeChangeSet } = createFlushEventArgs({
            entityManager,
            changeSets: [],
            collectionUpdates: [item.tags as Collection<AnyEntity>],
        });

        await createSubscriber(entityManager).onFlush(args);

        expect(computeChangeSet).toHaveBeenCalledTimes(1);
        expect(computeChangeSet.mock.calls[0][0]).toMatchObject({ entityId: ITEM_ID, type: ActionLogType.updated, snapshot: { tags: [TAG_A_ID] } });
    });

    it("logs one entry when the selection and another field changed together", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", tags: [entityManager.getReference(Tag, TAG_A_ID)] });
        const { args, computeChangeSet } = createFlushEventArgs({
            entityManager,
            changeSets: [createChangeSet(entityManager, item, ChangeSetType.UPDATE)],
            collectionUpdates: [item.tags as Collection<AnyEntity>],
        });

        await createSubscriber(entityManager).onFlush(args);

        expect(computeChangeSet).toHaveBeenCalledTimes(1);
    });

    // A created entity is logged in afterCreate, together with its selection.
    it("logs no update for the selection of a created entity", async () => {
        const entityManager = orm.em.fork();
        const item = entityManager.create(Item, { id: ITEM_ID, name: "Item", tags: [entityManager.getReference(Tag, TAG_A_ID)] });
        const { args, computeChangeSet } = createFlushEventArgs({
            entityManager,
            changeSets: [createChangeSet(entityManager, item, ChangeSetType.CREATE)],
            collectionUpdates: [item.tags as Collection<AnyEntity>],
        });

        await createSubscriber(entityManager).onFlush(args);

        expect(computeChangeSet).not.toHaveBeenCalled();
    });
});
