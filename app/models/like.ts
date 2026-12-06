import { LikeSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import Video from './video.ts'
import Comment from './comment.ts'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

export default class Like extends LikeSchema {
  @belongsTo(() => Video) declare video: BelongsTo<typeof Video>
  @belongsTo(() => Comment) declare comment: BelongsTo<typeof Comment>

  static ofVideo(videoId: number) {
    return this.query().where('videoId', videoId).whereNull('commentId')
  }
}
