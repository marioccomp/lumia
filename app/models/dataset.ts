import { DatasetSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import User from './user.ts'
import Exercise from './exercise.ts'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'

export type DatasetColumn = { name: string; type: string }

export default class Dataset extends DatasetSchema {
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @hasMany(() => Exercise) declare exercises: HasMany<typeof Exercise>

  get sizeLabel() {
    const units = ['B', 'KB', 'MB', 'GB']
    let size = Number(this.sizeBytes ?? 0)
    let unit = 0
    while (size >= 1024 && unit < units.length - 1) {
      size /= 1024
      unit++
    }
    return `${size.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${units[unit]}`
  }

  static visibleTo(userId?: number) {
    return this.query().where((q) => {
      q.where('visibility', 'public')
      if (userId) q.orWhere('userId', userId)
    })
  }

  get columns(): DatasetColumn[] {
    if (!this.schema) return []
    return typeof this.schema === 'string' ? JSON.parse(this.schema) : (this.schema as any)
  }
}
