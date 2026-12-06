import { ExerciseSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from './user.ts'
import Dataset from './dataset.ts'
import ExerciseAttempt from './exercise_attempt.ts'

export const DIFFICULTIES = {
  facil: 'Fácil',
  medio: 'Médio',
  dificil: 'Difícil',
} as const

export const KINDS = {
  gabarito: 'Com gabarito',
  livre: 'Livre',
} as const

export type Difficulty = keyof typeof DIFFICULTIES
export type Kind = keyof typeof KINDS

export default class Exercise extends ExerciseSchema {
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @belongsTo(() => Dataset) declare dataset: BelongsTo<typeof Dataset>
  @hasMany(() => ExerciseAttempt) declare attempts: HasMany<typeof ExerciseAttempt>

  get difficultyLabel() {
    return DIFFICULTIES[this.difficulty as Difficulty] ?? this.difficulty
  }

  get kindLabel() {
    return KINDS[this.kind as Kind] ?? this.kind
  }

  get hasAnswerKey() {
    return this.kind === 'gabarito'
  }
}
