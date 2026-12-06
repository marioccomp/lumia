import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'likes'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropUnique(['video_id', 'user_id'])
    })

    this.schema.raw(
      'CREATE UNIQUE INDEX likes_video_user_unique ON likes (video_id, user_id) WHERE comment_id IS NULL'
    )
    this.schema.raw(
      'CREATE UNIQUE INDEX likes_comment_user_unique ON likes (comment_id, user_id) WHERE comment_id IS NOT NULL'
    )
  }

  async down() {
    this.schema.raw('DROP INDEX IF EXISTS likes_comment_user_unique')
    this.schema.raw('DROP INDEX IF EXISTS likes_video_user_unique')

    this.schema.alterTable(this.tableName, (table) => {
      table.unique(['video_id', 'user_id'])
    })
  }
}
