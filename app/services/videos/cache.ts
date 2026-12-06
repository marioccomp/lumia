import cache from '@adonisjs/cache/services/main'

export const VIDEO_LIST_CACHE_KEYS = {
  home: 'home:videos',
  list: 'videos:list',
} as const

export async function invalidateVideoListings() {
  await cache.deleteMany({ keys: Object.values(VIDEO_LIST_CACHE_KEYS) })
}
