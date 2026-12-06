import type { HttpContext } from '@adonisjs/core/http'
import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import storage from '#services/storage/index'
import { updateChannelValidator } from '#validators/user'
import db from '@adonisjs/lucid/services/db'
import ChannelLink from '#models/channel_link'
import Video from '#models/video'
import View from '#models/view'
import UserSubscribe from '#models/user_subscribe'
import SavedVideo from '#models/saved_video'
import User from '#models/user'
import toVideoCard from '#services/videos/to_video_card'

export default class ChannelController {
  async me({ auth, view }: HttpContext) {
    const channelUser = auth.getUserOrFail()

    return this.renderChannel(view, channelUser, channelUser)
  }

  async show({ auth, params, view }: HttpContext) {
    const channelUser = await User.findByOrFail('username', params.username)

    return this.renderChannel(view, channelUser, auth.user)
  }

  private async renderChannel(view: HttpContext['view'], channelUser: User, viewer?: User) {
    const isOwner = viewer?.id === channelUser.id

    await channelUser.load('links', (query) => {
      query.orderBy('position', 'asc')
    })

    const channelVideos = () =>
      Video.query()
        .where('userId', channelUser.id)
        .where('status', 'ready')
        .if(!isOwner, (query) => query.where('visibility', 'public'))
        .orderBy('createdAt', 'desc')
        .preload('user')
        .withCount('views')

    const [subscribers, views, videos, courses, savedVideos, subscription] = await Promise.all([
      UserSubscribe.query().where('channelId', channelUser.id).count('* as total'),

      View.query()
        .whereIn('videoId', Video.query().select('id').where('userId', channelUser.id))
        .count('* as total'),

      channelVideos().where((query) => {
        query.where('course', false).orWhereNull('course')
      }),

      channelVideos().where('course', true),

      isOwner
        ? Video.query()
            .whereIn('id', SavedVideo.query().select('videoId').where('user_id', channelUser.id))
            .where((query) => {
              query.whereNot('visibility', 'private').orWhere('userId', channelUser.id)
            })
            .preload('user')
            .withCount('views')
        : [],

      viewer && !isOwner
        ? UserSubscribe.query()
            .where('channelId', channelUser.id)
            .where('subscriberId', viewer.id)
            .first()
        : null,
    ])

    return view.render('pages/channels/show', {
      channelUser,
      isOwner,
      hasSubscribed: !!subscription,
      avatarUrl: channelUser.avatarKey ? storage.url(channelUser.avatarKey) : null,
      coverUrl: channelUser.coverKey ? storage.url(channelUser.coverKey) : null,
      stats: {
        subscribers: Number(subscribers[0].$extras.total ?? 0),
        videos: videos.length,
        courses: courses.length,
        views: Number(views[0].$extras.total ?? 0),
      },
      videos: videos.map((video) => toVideoCard(video)),
      courses: courses.map((video) => toVideoCard(video)),
      savedVideos: savedVideos.map((video) => toVideoCard(video)),
    })
  }

  async edit({ auth, view }: HttpContext) {
    const channelUser = auth.getUserOrFail()

    await channelUser.load('links', (query) => {
      query.orderBy('position', 'asc')
    })

    return view.render('pages/channels/edit', {
      channelUser,
      avatarUrl: channelUser.avatarKey ? storage.url(channelUser.avatarKey) : null,
      coverUrl: channelUser.coverKey ? storage.url(channelUser.coverKey) : null,
    })
  }

  async update({ auth, request, response, session }: HttpContext) {
    const channelUser = auth.getUserOrFail()

    const { avatar, cover, links, ...payload } = await request.validateUsing(
      updateChannelValidator,
      { meta: { userId: channelUser.id } }
    )

    const newKeys: string[] = []
    const oldKeys: string[] = []

    const images = [
      { file: avatar, attribute: 'avatarKey', directory: 'avatars' },
      { file: cover, attribute: 'coverKey', directory: 'covers' },
    ] as const

    try {
      channelUser.merge(payload)

      for (const { file, attribute, directory } of images) {
        if (!file) continue

        if (!file.tmpPath || !file.extname || !file.type || !file.subtype) {
          throw new Error('Não foi possível processar a imagem enviada.')
        }

        const key = `${channelUser.id}/${directory}/${randomUUID()}.${file.extname}`
        newKeys.push(key)

        await storage.put(key, createReadStream(file.tmpPath), `${file.type}/${file.subtype}`)

        const oldKey = channelUser[attribute]
        if (oldKey) oldKeys.push(oldKey)

        channelUser[attribute] = key
      }

      await db.transaction(async (trx) => {
        channelUser.useTransaction(trx)
        await channelUser.save()

        await ChannelLink.query({ client: trx }).where('userId', channelUser.id).delete()

        if (links?.length) {
          const linkTitles = {
            site: 'Site',
            linkedin: 'LinkedIn',
            github: 'GitHub',
            instagram: 'Instagram',
            youtube: 'YouTube',
            outro: 'Outro',
          }

          await ChannelLink.createMany(
            links.map((link, position) => ({
              ...link,
              title: link.type === 'outro' ? (link.title ?? 'Outro') : linkTitles[link.type],
              userId: channelUser.id,
              position,
            })),
            { client: trx }
          )
        }
      })
    } catch (error) {
      await Promise.allSettled(newKeys.map((key) => storage.delete(key)))
      throw error
    }

    await Promise.allSettled(oldKeys.map((key) => storage.delete(key)))

    session.flash('notification', {
      title: 'Canal atualizado',
      message: 'Suas alterações foram salvas com sucesso.',
      status: 'success',
    })

    return response.redirect().toRoute('channels.me')
  }
}
