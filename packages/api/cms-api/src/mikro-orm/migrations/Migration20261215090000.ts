import { Migration } from "@mikro-orm/migrations";

export class Migration20261215090000 extends Migration {
    override async up(): Promise<void> {
        this.addSql(`create index "ActionLog_createdAt_index" on "ActionLog" ("createdAt");`);
        this.addSql(`create index "ActionLog_entityName_createdAt_index" on "ActionLog" ("entityName", "createdAt");`);
    }
}
