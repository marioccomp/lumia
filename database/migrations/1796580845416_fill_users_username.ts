import { BaseSchema } from '@adonisjs/lucid/schema'
import generateUsername from '#services/users/generate_username'

export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      const users = await db.from('users').whereNull('username').select('id', 'email')

      for (const user of users) {
        await db
          .from('users')
          .where('id', user.id)
          .update({ username: await generateUsername(user.email, db) })
      }
    })
  }

  async down() {}
}
