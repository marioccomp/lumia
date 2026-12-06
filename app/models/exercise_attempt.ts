import { ExerciseAttemptSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from './user.ts'
import Exercise from './exercise.ts'

export default class ExerciseAttempt extends ExerciseAttemptSchema {
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @belongsTo(() => Exercise) declare exercise: BelongsTo<typeof Exercise>
}
