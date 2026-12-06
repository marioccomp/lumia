import vine from '@vinejs/vine'

export const likeVideo = vine.create({
  commentId: vine.number().withoutDecimals().positive(),
})
