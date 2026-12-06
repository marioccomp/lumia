import { postJson } from '../datasets/query.js'

export const commentLike = ({ videoId, commentId, liked, count }) => ({
  liked,
  count,
  loading: false,

  async toggle() {
    if (this.loading) return
    this.loading = true

    const previous = { liked: this.liked, count: this.count }
    this.liked = !this.liked
    this.count += this.liked ? 1 : -1

    try {
      const data = await postJson(`/videos/${videoId}/comments/like`, { commentId })
      this.liked = data.liked
      this.count = data.likesCount
    } catch {
      Object.assign(this, previous)
    } finally {
      this.loading = false
    }
  },
})

export default ({ videoId, count }) => ({
  text: '',
  count,
  sending: false,
  error: null,
  created: [],

  async submit() {
    if (this.sending) return
    if (!this.text.trim()) {
      this.error = 'Escreva um comentário'
      return
    }

    this.sending = true
    this.error = null
    try {
      const comment = await postJson(`/videos/${videoId}/comments`, { text: this.text })
      this.created.unshift(comment)
      this.count++
      this.text = ''
    } catch (e) {
      this.error = e.message
    } finally {
      this.sending = false
    }
  },
})
