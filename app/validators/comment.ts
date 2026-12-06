import vine, { SimpleMessagesProvider } from '@vinejs/vine'

export const createCommentValidator = vine.create({
  text: vine.string().trim().minLength(1).maxLength(1000),
})

createCommentValidator.messagesProvider = new SimpleMessagesProvider({
  'text.required': 'Escreva um comentário',
  'text.minLength': 'Escreva um comentário',
  'text.maxLength': 'O comentário pode ter no máximo {{ max }} caracteres',
})
