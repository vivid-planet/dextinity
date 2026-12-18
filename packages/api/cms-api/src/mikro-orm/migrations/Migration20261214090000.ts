import { Migration } from "@mikro-orm/migrations";

export class Migration20261214090000 extends Migration {
    override async up(): Promise<void> {
        this.addSql(`ALTER TABLE "DamFile" ADD COLUMN "fullText" tsvector NULL;`);
        this.addSql(
            `UPDATE "DamFile" SET "fullText" = setweight(to_tsvector('simple', "name"), 'A') || setweight(to_tsvector('simple', coalesce("title", '')), 'B') || setweight(to_tsvector('simple', coalesce("altText", '')), 'C');`,
        );
        this.addSql(`CREATE INDEX "DamFile_fullText_index" ON "DamFile" USING gin("fullText");`);
    }
}
