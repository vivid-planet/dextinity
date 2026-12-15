import { Migration } from "@mikro-orm/migrations";

export class Migration20261215100000 extends Migration {
    override async up(): Promise<void> {
        this.addSql(`ALTER TABLE "ActionLog" ALTER COLUMN "entityId" TYPE text;`);
    }
}
