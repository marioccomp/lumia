import type Video from '#models/video'
import storage from '#services/storage/index'

export function formatDuration(seconds: number | null) {
  if (!seconds || seconds <= 0) return null
  const total = Math.round(seconds)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}` : `${minutes}:${secs}`
}

export default function toVideoCard(video: Video, { relativeDate = true } = {}) {
  return {
    id: video.id,
    title: video.title,
    views: Number(video.$extras.views_count),
    thumbnailUrl: video.thumbnailKey ? storage.url(video.thumbnailKey) : null,
    url: storage.url(video.storageKey),
    channelId: video.user.id,
    channel: video.user.fullName ?? video.user.email,
    channelUrl: video.user.channelUrl,
    channelAvatarUrl: video.user.avatarUrl,
    channelInitials: video.user.initials,
    duration: formatDuration(video.duration),
    postedAt: relativeDate
      ? (video.createdAt?.toRelative() ?? '')
      : (video.createdAt?.toISO() ?? ''),
  }
}
