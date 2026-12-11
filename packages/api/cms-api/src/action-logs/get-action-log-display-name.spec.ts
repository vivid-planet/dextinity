import { describe, expect, it } from "vitest";

import { EntityInfo } from "../entity-info/entity-info.decorator.js";
import { ActionLogs } from "./action-logs.decorator.js";
import { getActionLogDisplayName } from "./get-action-log-display-name.js";

@EntityInfo<NamedEntity>({ name: "title", secondaryInformation: "slug" })
@ActionLogs()
class NamedEntity {
    title: string;
    slug: string;
}

@EntityInfo<EntityWithRelationName>({ name: "product.title" })
@ActionLogs<EntityWithRelationName>({ name: "label" })
class EntityWithRelationName {
    product: { title: string };
    label: string;
}

@EntityInfo({ sql: `SELECT "name", NULL "secondaryInformation", true "visible", "id"::text "id", 'File' "entityName" FROM "File"` })
@ActionLogs<EntityWithSqlInfo>({ name: "name" })
class EntityWithSqlInfo {
    name: string;
}

@EntityInfo<EntityWithBothNames>({ name: "title" })
@ActionLogs<EntityWithBothNames>({ name: "label" })
class EntityWithBothNames {
    title: string;
    label: string;
}

@ActionLogs()
class EntityWithoutName {
    title: string;
}

class NamedSubEntity extends NamedEntity {}

describe("getActionLogDisplayName", () => {
    it("reads the name of @EntityInfo from the snapshot", () => {
        expect(getActionLogDisplayName(NamedEntity, { title: "Summer sale", slug: "summer-sale" })).toBe("Summer sale");
    });

    it("prefers the name of @EntityInfo over the name of @ActionLogs", () => {
        expect(getActionLogDisplayName(EntityWithBothNames, { title: "Title", label: "Label" })).toBe("Title");
    });

    it("falls back to the name of @ActionLogs when the snapshot has no value for the name of @EntityInfo", () => {
        expect(getActionLogDisplayName(EntityWithBothNames, { title: "", label: "Label" })).toBe("Label");
    });

    it("falls back to the name of @ActionLogs when the name of @EntityInfo is a path through a relation", () => {
        expect(getActionLogDisplayName(EntityWithRelationName, { product: "1", label: "Label" })).toBe("Label");
    });

    it("falls back to the name of @ActionLogs when @EntityInfo is given as SQL", () => {
        expect(getActionLogDisplayName(EntityWithSqlInfo, { name: "image.jpg" })).toBe("image.jpg");
    });

    it("returns null when neither name can be read from the snapshot", () => {
        expect(getActionLogDisplayName(EntityWithoutName, { title: "Title" })).toBeNull();
        expect(getActionLogDisplayName(NamedEntity, { slug: "summer-sale" })).toBeNull();
    });

    it("returns null for an entry without a snapshot", () => {
        expect(getActionLogDisplayName(NamedEntity, undefined)).toBeNull();
    });

    it("names a deleted entity from the snapshot stored with its deletion", () => {
        const snapshotOfDeletion = { id: "1", title: "Deleted product", slug: "deleted-product" };

        expect(getActionLogDisplayName(NamedEntity, snapshotOfDeletion)).toBe("Deleted product");
    });

    it("names each entry with the value of its own snapshot", () => {
        expect(getActionLogDisplayName(NamedEntity, { title: "Old title" })).toBe("Old title");
        expect(getActionLogDisplayName(NamedEntity, { title: "New title" })).toBe("New title");
    });

    it("converts a number to a string", () => {
        expect(getActionLogDisplayName(NamedEntity, { title: 2026 })).toBe("2026");
    });

    it("reads the decorators of a parent class", () => {
        expect(getActionLogDisplayName(NamedSubEntity, { title: "Title" })).toBe("Title");
    });
});
