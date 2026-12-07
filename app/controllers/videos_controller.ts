import type { HttpContext } from '@adonisjs/core/http'
import { randomUUID } from 'node:crypto'
import storage from '#services/storage/index'
import { videoValidator, updateVideoValidator } from '#validators/video'
import logger from '@adonisjs/core/services/logger'
import path from 'node:path'
import Video from '#models/video'
import View from '#models/view'
import { DateTime } from 'luxon'
import cache from '@adonisjs/cache/services/main'
import listVideos from '#services/videos/list_videos'
import Like from '#models/like'
import SavedVideo from '#models/saved_video'
import UserSubscribe from '#models/user_subscribe'
import toVideoCard from '#services/videos/to_video_card'
import { VIDEO_LIST_CACHE_KEYS, invalidateVideoListings } from '#services/videos/cache'

export default class VideosController {
  async create({ view }: HttpContext) {
    return view.render('pages/videos/create/index')
  }

  async list({ view }: HttpContext) {
    const videos = await cache.getOrSet({
      key: VIDEO_LIST_CACHE_KEYS.list,
      ttl: '5m',
      factory: async () => {
        const rows = await listVideos({
          filters: { status: 'ready', visibility: 'public', course: false },
          withViews: true,
        })
        return rows.map((v) => toVideoCard(v, { relativeDate: false }))
      },
    })

    return view.render('pages/videos/index', {
      videos: videos.map((v) => ({
        ...v,
        postedAt: v.postedAt ? DateTime.fromISO(v.postedAt).toRelative() : '',
      })),
    })
  }

  async store({ request, auth, response, session }: HttpContext) {
    let key: string | undefined
    let thumbnailKey: string | undefined
    let videoSaved = false

    const thumbnailTypes: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
    }

    const user = auth.getUserOrFail()

    request.multipart.onFile(
      'video',
      { size: '500mb', extnames: ['mp4', 'mov', 'webm'] },
      async (part, reporter) => {
        part.pause()
        part.on('data', reporter)
        key = `${user?.id}/videos/${randomUUID()}${path.extname(part.file.clientName).toLowerCase()}`

        await storage.put(key, part)
      }
    )

    request.multipart.onFile(
      'thumbnail',
      { size: '300mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] },
      async (part, reporter) => {
        part.pause()
        part.on('data', reporter)

        const extension = path.extname(part.file.clientName).toLowerCase()

        thumbnailKey = `${user.id}/thumbnails/${randomUUID()}${extension}`

        await storage.put(
          thumbnailKey,
          part,
          thumbnailTypes[extension] ?? 'application/octet-stream'
        )
      }
    )

    try {
      await request.multipart.process()

      const data = await request.validateUsing(videoValidator)
      const file = request.file('video')
      const thumbnail = request.file('thumbnail')

      const thumbnailMimeType = thumbnail
        ? thumbnailTypes[path.extname(thumbnail.clientName).toLowerCase()]
        : undefined

      const thumbnailInvalid =
        thumbnail &&
        (!thumbnail.isValid ||
          !thumbnailKey ||
          thumbnailMimeType !== `${thumbnail.type}/${thumbnail.subtype}`)

      if (!key || !file || !file.isValid || thumbnailInvalid) {
        await Promise.allSettled([
          key ? storage.delete(key) : Promise.resolve(),
          thumbnailKey ? storage.delete(thumbnailKey) : Promise.resolve(),
        ])
        return response.badRequest({
          message: 'Arquivo de vídeo ou thumbnail inválido.',
          fileErrors: file?.errors ?? null,
          thumbnailErrors: thumbnail?.errors ?? null,
        })
      }

      const video = await Video.create({
        title: data.title,
        description: data.description,
        userId: user.id,
        storageKey: key,
        thumbnailKey: thumbnailKey ?? null,
        visibility: data.visibility,
        course: data.course ?? false,
      })

      videoSaved = true

      if (data.visibility === 'public') {
        await invalidateVideoListings()
      }

      session.flash('success', 'Video criado com sucesso')
      return response.redirect().toRoute('videos.created', { id: video.id })
    } catch (e) {
      if (!videoSaved) {
        await Promise.allSettled([
          key ? storage.delete(key) : Promise.resolve(),
          thumbnailKey ? storage.delete(thumbnailKey) : Promise.resolve(),
        ])
      }

      throw e
    }
  }

  async update({ params, request, response, auth }: HttpContext) {
    const video = await Video.query()
      .where('id', params.id)
      .where('userId', auth.getUserOrFail().id)
      .firstOrFail()

    const payload = await request.validateUsing(updateVideoValidator)

    video.merge(payload)

    await video.save()

    await invalidateVideoListings()

    return response.created({
      id: video.id,
    })
  }

  async created({ params, auth, view }: HttpContext) {
    try {
      const user = auth.getUserOrFail()
      const id = params.id

      const video = await Video.query().where('id', id).where('user_id', user.id).firstOrFail()

      return view.render('pages/videos/create/created', {
        video,
        videoUrl: storage.url(video.storageKey),
      })
    } catch (e) {
      throw e
    }
  }

  async show({ params, request, auth, view }: HttpContext) {
    try {
      const user = auth.user
      const id = params.id
      const ip = request.ip()

      const video = await Video.query()
        .where('id', id)
        .where((q) => {
          q.whereIn('visibility', ['public', 'unlisted'])
          if (user) q.orWhere('user_id', user.id)
        })
        .preload('user')
        .firstOrFail()

      logger.info(video.$attributes, 'Video encontrado')
      logger.info(user?.$attributes, 'User encontrado')

      const lastView = await View.query()
        .where('video_id', id)
        .where((q) => {
          q.where('ip', ip)
          if (user) q.orWhere('user_id', user.id)
        })
        .orderBy('created_at', 'desc')
        .first()

      lastView?.createdAt ? logger.info('Ja teve view aqui') : logger.info('nunca teve view')

      if (lastView?.createdAt) {
        const minutes = DateTime.now().diff(lastView.createdAt, 'minutes').minutes

        if (minutes > 5) {
          const newView = {
            ip,
            userId: user?.id ?? null,
            videoId: video.id,
          }
          await View.create(newView)
        }
      } else {
        const newView = {
          ip,
          userId: user?.id ?? null,
          videoId: video.id,
        }
        await View.create(newView)
      }

      const comments = await video
        .related('comments')
        .query()
        .preload('user')
        .withCount('likes')
        .orderBy('created_at', 'desc')
        .limit(20)

      const commentLikes = user
        ? await Like.query()
            .where('userId', user.id)
            .whereIn(
              'commentId',
              comments.map((c) => c.id)
            )
            .select('commentId')
        : []
      const likedCommentIds = commentLikes.map((l) => l.commentId)

      const [{ $extras }] = await View.query().where('video_id', id).count('* as total')
      const likes = await Like.ofVideo(video.id).count('* as total')
      const viewsCount = Number($extras.total)
      const likesCount = Number(likes[0].$extras.total)

      const [like, saved, subscribed, subscribers] = await Promise.all([
        user ? Like.ofVideo(video.id).where('userId', user.id).first() : null,
        user
          ? SavedVideo.query().where('videoId', video.id).where('userId', user.id).first()
          : null,
        user
          ? UserSubscribe.query()
              .where('subscriberId', user.id)
              .where('channelId', video.user.id)
              .first()
          : null,
        UserSubscribe.query().where('channelId', video.user.id).count('* as total'),
      ])

      const hasLiked = !!like
      const hasSaved = !!saved
      const hasSubscribed = !!subscribed

      const subscribersCount = Number(subscribers[0].$extras.total)

      const related = await listVideos({
        filters: { status: 'ready', visibility: 'public', excludeId: video.id },
        withViews: true,
        preferChannelId: video.userId ?? undefined,
        limit: 12,
      })

      return view.render('pages/videos/show', {
        relatedVideos: related.map((v) => toVideoCard(v, { relativeDate: true })),
        video,
        videoUrl: storage.url(video.storageKey),
        comments: comments.map((c) => ({
          id: c.id,
          text: c.text,
          createdAt: c.createdAt,
          user: c.user,
          likesCount: Number(c.$extras.likes_count ?? 0),
          liked: likedCommentIds.includes(c.id),
        })),
        viewsCount,
        hasLiked,
        likesCount,
        hasSaved,
        hasSubscribed,
        subscribersCount,
      })
    } catch (e) {
      throw e
    }
  }

  async delete({ auth, request, response }: HttpContext) {
    const { id } = request.params()
    const user = auth.getUserOrFail()

    const video = await Video.query().where('id', id).where('user_id', user.id).first()

    if (!video) {
      return response.unauthorized({
        message: 'Voce nao eh o dono desse video, ou o video não existe',
      })
    }

    await video.delete()

    await Promise.allSettled([
      storage.delete(video.storageKey),
      video.thumbnailKey ? storage.delete(video.thumbnailKey) : Promise.resolve(),
    ])

    if (video.visibility === 'public') {
      await invalidateVideoListings()
    }
    return response.noContent()
  }

  async save({ auth, params, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const id = params.id

    logger.info(`usuario ${user.fullName} salvando no video id ${id}`)

    await SavedVideo.firstOrCreate({ videoId: id, userId: user.id })

    return response.status(201).json({
      message: 'Video salvo com sucesso',
    })
  }

  async unsave({ response, auth, params }: HttpContext) {
    const user = auth.getUserOrFail()

    const videoId = params.id

    logger.info(`usuario ${user.fullName} unsalvando no video id ${videoId}`)

    const savedVideo = await SavedVideo.query()
      .where('video_id', videoId)
      .where('user_id', user.id)
      .firstOrFail()

    await savedVideo.delete()
    return response.noContent()
  }

  async saveDuration({ params, request, response }: HttpContext) {
    const seconds = Number(request.input('duration'))
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 6 * 3600) {
      return response.badRequest({ message: 'Duração inválida' })
    }

    const video = await Video.findOrFail(params.id)
    if (video.duration) return response.noContent()

    video.duration = Math.round(seconds)
    await video.save()
    await invalidateVideoListings()
    return response.noContent()
  }
}
