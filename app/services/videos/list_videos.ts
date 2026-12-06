import Video from '#models/video'

type ListVideosFilters = {
  userId?: number
  status?: 'ready' | 'processing' | 'failed'
  visibility?: 'public' | 'private'
  course?: boolean
  search?: string
  excludeId?: number
}

type ListVideosOptions = {
  filters?: ListVideosFilters
  withViews?: boolean
  preferChannelId?: number
  limit?: number
}

export default async function listVideos({
  filters = {},
  withViews = false,
  preferChannelId,
  limit,
}: ListVideosOptions = {}) {
  const query = Video.query()
    .if(filters.userId !== undefined, (q) => q.where('videos.user_id', filters.userId!))
    .if(filters.status, (q) => q.where('videos.status', filters.status!))
    .if(filters.visibility, (q) => q.where('videos.visibility', filters.visibility!))
    .if(filters.course !== undefined, (q) =>
      filters.course
        ? q.where('videos.course', true)
        : q.where((sub) => sub.where('videos.course', false).orWhereNull('videos.course'))
    )
    .if(filters.search, (q) =>
      q.where((sub) =>
        sub
          .whereLike('videos.title', `%${filters.search}%`)
          .orWhereLike('videos.description', `%${filters.search}%`)
      )
    )
    .if(filters.excludeId !== undefined, (q) => q.whereNot('videos.id', filters.excludeId!))
    .preload('user')

  if (withViews) {
    query
      .select('videos.*')
      .count('views.id as views_count')
      .leftJoin('views', 'videos.id', 'views.video_id')
      .groupBy('videos.id')
  }

  if (preferChannelId !== undefined) {
    query.orderByRaw('CASE WHEN videos.user_id = ? THEN 0 ELSE 1 END', [preferChannelId])
  }

  if (withViews) {
    query.orderBy('views_count', 'desc')
  }

  query.orderBy('videos.created_at', 'desc')

  if (limit) query.limit(limit)

  return query
}
