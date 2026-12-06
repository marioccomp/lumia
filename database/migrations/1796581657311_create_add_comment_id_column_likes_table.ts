import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * The `course` column was added to the original create_videos migration after
 * it had already run on some databases, so it may be missing. Add it only when
 * it does not exist yet.
 */
export default class extends BaseSchema {
  protected tableName = 'likes'

  async up() {
    const hasColumn = await this.schema.hasColumn(this.tableName, 'comment_id')
    if (hasColumn) return

    this.schema.alterTable(this.tableName, (table) => {
      table
        .integer('comment_id')
        .unsigned()
        .references('id')
        .inTable('comments')
        .onDelete('CASCADE')
    })
  }

  async down() {}
}
