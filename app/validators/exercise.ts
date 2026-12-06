import vine, { SimpleMessagesProvider } from '@vinejs/vine'

const messages = new SimpleMessagesProvider(
  {
    'required': 'Campo obrigatório',
    'requiredWhen': 'Campo obrigatório',
    'minLength': 'Use pelo menos {{ min }} caracteres',
    'maxLength': 'Use no máximo {{ max }} caracteres',
    'enum': 'Escolha uma das opções',
    'datasetId.number': 'Escolha um dataset',
    'datasetId.positive': 'Escolha um dataset',
    'datasetId.withoutDecimals': 'Escolha um dataset',
    'solutionSql.required': 'Escreva a consulta que resolve o exercício',
    'datasetId.required': 'Escolha um dataset',
  },
  {
    title: 'título',
    statement: 'enunciado',
    datasetId: 'dataset',
    difficulty: 'dificuldade',
    kind: 'tipo',
    solutionSql: 'solução',
  }
)

export const exerciseValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(80),
  statement: vine.string().trim().minLength(10).maxLength(2000),
  datasetId: vine.number().withoutDecimals().positive(),
  difficulty: vine.enum(['facil', 'medio', 'dificil']),
  kind: vine.enum(['gabarito', 'livre']),
  solutionSql: vine
    .string()
    .trim()
    .maxLength(5000)
    .optional()
    .requiredWhen('kind', '=', 'gabarito'),
  orderMatters: vine.boolean().optional(),
})
exerciseValidator.messagesProvider = messages

export const attemptValidator = vine.create({
  query: vine.string().trim().minLength(1).maxLength(5000),
})
attemptValidator.messagesProvider = messages
