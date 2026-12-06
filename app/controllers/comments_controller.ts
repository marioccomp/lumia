// import type { HttpContext } from '@adonisjs/core/http'

import Comment from '#models/comment'
import Like from '#models/like'
import Video from '#models/video'
import { createCommentValidator } from '#validators/comment'
import { likeVideo } from '#validators/like_video'
import type { HttpContext } from '@adonisjs/core/http'

export default class CommentsController {
  async create({ request, auth, params, response }: HttpContext) {
    const payload = await request.validateUsing(createCommentValidator)
    const user = auth.getUserOrFail()

    const video = await Video.query()
      .where('id', params.id)
      .where((q) => {
        q.whereIn('visibility', ['public', 'unlisted']).orWhere('userId', user.id)
      })
      .firstOrFail()

    const comment = await Comment.create({
      text: payload.text,
      videoId: video.id,
      userId: user.id,
    })

    return response.created({
      id: comment.id,
      text: comment.text,
      createdAt: comment.createdAt?.toISO() ?? null,
      user: {
        fullName: user.fullName ?? user.email,
        initials: user.initials,
      },
    })
  }

  async update({ request, session, auth, params }: HttpContext) {
    const payload = await request.validateUsing(createCommentValidator)
    const commentId = params.commentId
    const user = auth.getUserOrFail()

    const comment = await Comment.query()
      .where('id', commentId)
      .where('user_id', user.id)
      .firstOrFail()

    comment.merge(payload)

    await comment.save()

    session.flash('success', 'Video editado com sucesso')
  }

  async delete({ response, session, auth, params }: HttpContext) {
    const commentId = params.commentId
    const user = auth.getUserOrFail()

    const comment = await Comment.query()
      .where('id', commentId)
      .where('user_id', user.id)
      .firstOrFail()

    await comment.delete()

    session.flash('success', 'Video deletado com sucesso')
    return response.redirect().back()
  }

  async toggleLike({ request, response, auth, params }: HttpContext) {
    const { commentId } = await request.validateUsing(likeVideo)
    const user = auth.getUserOrFail()

    const video = await Video.query()
      .where('id', params.id)
      .where((q) => {
        q.whereIn('visibility', ['public', 'unlisted']).orWhere('userId', user.id)
      })
      .firstOrFail()

    const comment = await Comment.query()
      .where('id', commentId)
      .where('videoId', video.id)
      .firstOrFail()

    const existing = await Like.query()
      .where('commentId', comment.id)
      .where('userId', user.id)
      .first()

    if (existing) {
      await existing.delete()
    } else {
      await Like.create({ userId: user.id, videoId: video.id, commentId: comment.id })
    }

    const [{ $extras }] = await Like.query().where('commentId', comment.id).count('* as total')

    return response.ok({
      liked: !existing,
      likesCount: Number($extras.total),
    })
  }
}
