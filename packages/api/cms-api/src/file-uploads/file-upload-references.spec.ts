import {
    Collection,
    Embeddable,
    Embedded,
    Entity,
    ManyToMany,
    ManyToOne,
    MikroORM,
    OneToOne,
    PrimaryKey,
    Property,
    type Ref,
} from "@mikro-orm/postgresql";
import { describe, expect, it } from "vitest";

import { FileUpload } from "./entities/file-upload.entity";
import { getFileUploadReferences } from "./file-upload-references";

@Embeddable()
class Attachment {
    @ManyToOne(() => FileUpload, { ref: true, nullable: true })
    file?: Ref<FileUpload>;
}

@Entity()
class Product {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @ManyToOne(() => FileUpload, { ref: true, nullable: true })
    priceList?: Ref<FileUpload>;

    @ManyToMany(() => FileUpload)
    datasheets = new Collection<FileUpload>(this);

    @Embedded(() => Attachment)
    attachment: Attachment;

    @Embedded(() => Attachment, { object: true })
    jsonAttachment: Attachment;

    @Property({ type: "uuid" })
    sharedFileId: string;

    @ManyToOne(() => FileUpload, { ref: true, persist: false, joinColumn: "shared_file_id" })
    sharedFile: Ref<FileUpload>;

    @Property({ type: "uuid" })
    plainFileId: string;

    @ManyToOne(() => Product, { ref: true, nullable: true })
    parent?: Ref<Product>;
}

@Entity({ schema: "legal" })
class Contract {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @OneToOne(() => FileUpload, { ref: true, owner: true })
    document: Ref<FileUpload>;
}

@Entity({ discriminatorColumn: "type", abstract: true })
abstract class Page {
    @PrimaryKey({ type: "uuid" })
    id: string;

    @Property()
    type: string;

    @ManyToOne(() => FileUpload, { ref: true })
    header: Ref<FileUpload>;
}

@Entity({ discriminatorValue: "article" })
class Article extends Page {}

@Entity({ discriminatorValue: "landing" })
class LandingPage extends Page {}

async function getReferences(entities: Parameters<typeof MikroORM.init>[0]) {
    const orm = await MikroORM.init({ dbName: "test", connect: false, ...entities });
    return getFileUploadReferences(Object.values(orm.getMetadata().getAll()));
}

describe("getFileUploadReferences", () => {
    it("should find every column that links to a file upload through a relation", async () => {
        const references = await getReferences({ entities: [FileUpload, Attachment, Product, Contract, Page, Article, LandingPage] });

        expect(references).toHaveLength(6);
        expect(references).toEqual(
            expect.arrayContaining([
                { table: "product", column: "price_list_id" },
                { table: "product_datasheets", column: "file_upload_id" },
                { table: "product", column: "attachment_file_id" },
                { table: "product", column: "shared_file_id" },
                { table: "legal.contract", column: "document_id" },
                { table: "page", column: "header_id" },
            ]),
        );
    });

    it("should return nothing if no entity has a relation to a file upload", async () => {
        expect(await getReferences({ entities: [FileUpload] })).toEqual([]);
    });
});
