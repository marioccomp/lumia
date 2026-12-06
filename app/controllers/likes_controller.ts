import Like from '#models/like'
import { HttpContext } from '@adonisjs/core/http'

export default class LikesController {
  async store({ response, auth, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const videoId = Number(params.id)

    const existing = await Like.ofVideo(videoId).where('userId', user.id).first()
    if (!existing) {
      await Like.create({ userId: user.id, videoId, commentId: null })
    }

    return response.status(201).json({
      message: 'Like criado com sucesso',
    })
  }

  async delete({ response, auth, params }: HttpContext) {
    const user = auth.getUserOrFail()

    const like = await Like.ofVideo(Number(params.id)).where('userId', user.id).firstOrFail()

    await like.delete()
    return response.noContent()
  }
}
