import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'exercises'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('user_id').references('id').inTable('users').onDelete('CASCADE').notNullable()
      table
        .integer('dataset_id')
        .references('id')
        .inTable('datasets')
        .onDelete('CASCADE')
        .notNullable()

      table.string('title').notNullable()
      table.text('statement').notNullable()
      table.enum('difficulty', ['facil', 'medio', 'dificil']).notNullable().defaultTo('facil')

      table.enum('kind', ['gabarito', 'livre']).notNullable().defaultTo('gabarito')

      table.text('solution_sql').nullable()

      table.text('expected_result').nullable()
      table.boolean('order_matters').notNullable().defaultTo(false)

      table.index(['dataset_id'])
      table.index(['user_id'])

      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
