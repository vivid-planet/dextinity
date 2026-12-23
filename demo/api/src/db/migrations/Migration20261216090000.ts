import { Migration } from '@mikro-orm/migrations';

export class Migration20261216090000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "Manufacturer" add column "descriptionAsMarkdown" text null, add column "descriptionAsHtml" text null;`);
  }

}
