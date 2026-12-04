import { Embedded, Entity, Index, ManyToOne, OneToMany, PrimaryKey, Property } from "@mikro-orm/decorators/legacy";
import { ArrayType, BaseEntity, Cascade, OptionalProps } from "@mikro-orm/postgresql";
import type { Type } from "@nestjs/common";
import { Field, ID, Int, ObjectType } from "@nestjs/graphql";
import { randomUUID } from "crypto";

import { ActionLogs } from "../../../action-logs/action-logs.decorator.js";
import { EntityInfo } from "../../../entity-info/entity-info.decorator.js";
import { RequiredPermission } from "../../../user-permissions/decorators/required-permission.decorator.js";
import type { DamScopeInterface } from "../../types.js";
import type { FileInterface } from "./file.entity.js";
import { resolveFileEntity, resolveFolderEntity } from "./resolve-dam-entity.js";

export interface FolderInterface extends BaseEntity {
    [OptionalProps]?:
        "createdAt" | "updatedAt" | "archived" | "children" | "numberOfFiles" | "files" | "numberOfChildFolders" | "isInboxFromOtherScope";
    id: string;
    name: string;
    parent: FolderInterface | null;
    children: FolderInterface[];
    numberOfChildFolders: number;
    numberOfFiles: number;
    mpath: string[];
    archived: boolean;
    isInboxFromOtherScope: boolean;
    files: FileInterface[];
    createdAt: Date;
    updatedAt: Date;
    scope?: DamScopeInterface;
}

export function createFolderEntity({ Scope }: { Scope?: Type<DamScopeInterface> } = {}): Type<FolderInterface> {
    @Entity({ abstract: true })
    @ObjectType({ isAbstract: true })
    class FolderBase extends BaseEntity implements FolderInterface {
        [OptionalProps]?:
            "createdAt" | "updatedAt" | "archived" | "children" | "numberOfFiles" | "files" | "numberOfChildFolders" | "isInboxFromOtherScope";

        @PrimaryKey({ columnType: "uuid" })
        @Field(() => ID)
        id: string = randomUUID();

        @Property({ columnType: "text" })
        @Field()
        name: string;

        @ManyToOne({
            entity: () => resolveFolderEntity(),
            inversedBy: (folder: FolderInterface) => folder.children,
            joinColumn: "parentId",
            nullable: true,
            // Not Cascade.ALL: removing a folder must not remove its parent.
            cascade: [Cascade.PERSIST],
        })
        parent: FolderInterface | null;

        @OneToMany(() => resolveFolderEntity(), (folder: FolderInterface) => folder.parent)
        children: FolderInterface[];

        @Property({ persist: false })
        @Field(() => Int)
        numberOfChildFolders: number;

        @Property({ persist: false })
        @Field(() => Int)
        numberOfFiles: number;

        @Property({ columnType: "uuid[]", type: ArrayType })
        @Index()
        @Field(() => [ID])
        mpath: string[];

        @Property({ columnType: "boolean" })
        @Field()
        archived: boolean = false;

        @Property({ columnType: "boolean" })
        @Field()
        isInboxFromOtherScope: boolean = false;

        @OneToMany(() => resolveFileEntity(), (file: FileInterface) => file.folder)
        files: FileInterface[];

        @Property({ columnType: "timestamp with time zone" })
        @Field()
        createdAt: Date = new Date();

        @Property({
            columnType: "timestamp with time zone",
            onUpdate: () => new Date(),
        })
        @Field()
        updatedAt: Date = new Date();
    }

    if (Scope) {
        @EntityInfo<FolderInterface>({ name: "name" })
        @Entity({ tableName: FOLDER_TABLE_NAME })
        @ObjectType("DamFolder")
        @RequiredPermission("dam")
        @ActionLogs()
        class DamFolder extends FolderBase {
            @Embedded(() => Scope)
            @Field(() => Scope)
            scope: typeof Scope;

            @Field(() => DamFolder, { nullable: true })
            parent: DamFolder | null;
        }
        return DamFolder;
    } else {
        @EntityInfo<FolderInterface>({ name: "name" })
        @Entity({ tableName: FOLDER_TABLE_NAME })
        @ObjectType("DamFolder")
        @RequiredPermission("dam", { skipScopeCheck: true })
        @ActionLogs()
        class DamFolder extends FolderBase {
            @Field(() => DamFolder, { nullable: true })
            parent: DamFolder | null;
        }
        return DamFolder;
    }
}

export const FOLDER_TABLE_NAME = "DamFolder";
