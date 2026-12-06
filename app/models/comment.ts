import { CommentSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import User from '#models/user'
import Like from '#models/like'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

export default class Comment extends CommentSchema {
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @hasMany(() => Like) declare likes: HasMany<typeof Like>
}
