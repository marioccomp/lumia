// import type { HttpContext } from '@adonisjs/core/http'

import Dataset from '#models/dataset'
import Exercise from '#models/exercise'
import cache from '@adonisjs/cache/services/main'
import type { HttpContext } from '@adonisjs/core/http'
import listVideos from '#services/videos/list_videos'
import toVideoCard from '#services/videos/to_video_card'
import toExerciseCard, { solvedExerciseIds } from '#services/exercises/to_exercise_card'
import toDatasetCard from '#services/datasets/to_dataset_card'
import { DateTime } from 'luxon'
import { VIDEO_LIST_CACHE_KEYS } from '#services/videos/cache'

export default class HomeController {
  async show({ view, auth }: HttpContext) {
    const user = auth.user

    const [videos, exercises, datasets, solvedIds] = await Promise.all([
      cache.getOrSet({
        key: VIDEO_LIST_CACHE_KEYS.home,
        ttl: '5m',
        factory: async () => {
          const rows = await listVideos({
            filters: { status: 'ready', visibility: 'public' },
            withViews: true,
            limit: 8,
          })
          return rows.map((v) => toVideoCard(v, { relativeDate: false }))
        },
      }),
      Exercise.query()
        .whereIn('datasetId', Dataset.visibleTo(user?.id).select('id'))
        .preload('dataset')
        .preload('user')
        .orderBy('createdAt', 'desc')
        .limit(6),
      Dataset.visibleTo(user?.id)
        .preload('user')
        .withCount('exercises')
        .orderBy('createdAt', 'desc')
        .limit(6),
      solvedExerciseIds(user?.id),
    ])

    return view.render('pages/home', {
      videos: videos.map((v) => ({
        ...v,
        postedAt: v.postedAt ? DateTime.fromISO(v.postedAt).toRelative() : '',
      })),
      exercises: exercises.map((e) => toExerciseCard(e, { userId: user?.id, solvedIds })),
      datasets: datasets.map((d) => toDatasetCard(d, user?.id)),
    })
  }
}
