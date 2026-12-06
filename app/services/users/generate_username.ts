import db from '@adonisjs/lucid/services/db'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'

export default async function generateUsername(
  email: string,
  client: QueryClientContract = db.connection()
) {
  const prefix = email
    .split('@')[0]
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)

  const base = prefix.length >= 3 ? prefix : `user_${prefix}`

  let username = base
  let suffix = 1

  while (await client.from('users').where('username', username).first()) {
    suffix++
    username = `${base}${suffix}`
  }

  return username
}
