import Dataset from '#models/dataset'
import Exercise from '#models/exercise'
import listVideos from '#services/videos/list_videos'
import toVideoCard from '#services/videos/to_video_card'
import toExerciseCard, { solvedExerciseIds } from '#services/exercises/to_exercise_card'
import toDatasetCard from '#services/datasets/to_dataset_card'
import type { HttpContext } from '@adonisjs/core/http'

const TYPES = ['todos', 'videos', 'exercicios', 'datasets'] as const
type SearchType = (typeof TYPES)[number]

export default class SearchController {
  async index({ request, view, auth }: HttpContext) {
    const user = auth.user
    const q = String(request.input('q') ?? '')
      .trim()
      .slice(0, 100)
    const type: SearchType = TYPES.includes(request.input('tipo')) ? request.input('tipo') : 'todos'

    if (!q) {
      return view.render('pages/search', {
        q,
        type,
        videos: [],
        exercises: [],
        datasets: [],
        total: 0,
      })
    }

    const like = `%${q}%`
    const wants = (t: SearchType) => type === 'todos' || type === t

    const [videos, exercises, datasets] = await Promise.all([
      wants('videos')
        ? listVideos({
            filters: { status: 'ready', visibility: 'public', search: q },
            withViews: true,
            limit: 24,
          })
        : [],
      wants('exercicios')
        ? Exercise.query()
            .whereIn('datasetId', Dataset.visibleTo(user?.id).select('id'))
            .where((sub) => sub.whereLike('title', like).orWhereLike('statement', like))
            .preload('dataset')
            .preload('user')
            .orderBy('createdAt', 'desc')
            .limit(12)
        : [],
      wants('datasets')
        ? Dataset.visibleTo(user?.id)
            .where((sub) => sub.whereLike('name', like).orWhereLike('description', like))
            .preload('user')
            .withCount('exercises')
            .orderBy('createdAt', 'desc')
            .limit(12)
        : [],
    ])

    const solvedIds = await solvedExerciseIds(user?.id)

    return view.render('pages/search', {
      q,
      type,
      videos: videos.map((v) => toVideoCard(v, { relativeDate: true })),
      exercises: exercises.map((e) => toExerciseCard(e, { userId: user?.id, solvedIds })),
      datasets: datasets.map((d) => toDatasetCard(d, user?.id)),
      total: videos.length + exercises.length + datasets.length,
    })
  }
}
