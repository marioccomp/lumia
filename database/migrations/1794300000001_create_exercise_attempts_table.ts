import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'exercise_attempts'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('exercise_id')
        .references('id')
        .inTable('exercises')
        .onDelete('CASCADE')
        .notNullable()
      table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable()
      table.text('query').notNullable()
      table.boolean('correct').notNullable()

      table.index(['exercise_id', 'user_id'])

      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
