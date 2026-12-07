import Dataset from '#models/dataset'
import Exercise, { DIFFICULTIES, KINDS } from '#models/exercise'
import ExerciseAttempt from '#models/exercise_attempt'
import { QUERY_LIMITS, QueryError, runDatasetQuery } from '#services/datasets/query_runner'
import { gradeResult, type ExpectedResult } from '#services/exercises/grader'
import toExerciseCard, { solvedExerciseIds } from '#services/exercises/to_exercise_card'
import { attemptValidator, exerciseValidator } from '#validators/exercise'
import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import { HintUnavailableError, askForHint } from '#services/exercises/hint_tutor'

const DATASET_LIMITS = {
  maxFileSize: '10 MB',
  formats: 'CSV, JSON ou Parquet',
  maxRows: QUERY_LIMITS.maxRows,
  timeoutSeconds: QUERY_LIMITS.timeoutMs / 1000,
}

export default class ExercisesController {
  private visibleExercises(userId?: number) {
    return Exercise.query().whereIn('datasetId', Dataset.visibleTo(userId).select('id'))
  }

  private async findOwnedExercise(id: number, userId: number) {
    return Exercise.query().where('id', id).where('userId', userId).firstOrFail()
  }

  private async datasetOptions(userId: number) {
    const datasets = await Dataset.visibleTo(userId).preload('user').orderBy('createdAt', 'desc')

    return datasets.map((d) => ({
      id: d.id,
      name: d.name,
      description: d.description,
      rowCount: d.rowCount,
      columns: d.columns,
      owner: d.userId === userId ? 'Seu' : (d.user.fullName ?? 'Comunidade'),
      visibility: d.visibility,
    }))
  }

  private async buildAnswerKey(
    dataset: Dataset,
    solutionSql: string
  ): Promise<{ expected: ExpectedResult } | { error: string }> {
    try {
      const result = await runDatasetQuery(dataset, solutionSql)
      if (result.truncated) {
        return {
          error: `O gabarito pode ter no máximo ${QUERY_LIMITS.maxRows} linhas. Use filtros, agregações ou LIMIT.`,
        }
      }
      return { expected: { columns: result.columns, rows: result.rows } }
    } catch (e) {
      if (e instanceof QueryError) return { error: e.message }
      throw e
    }
  }

  private async validateForm({ request, auth }: HttpContext): Promise<
    | { error: Record<string, string[]> }
    | {
        values: Pick<
          Exercise,
          | 'title'
          | 'statement'
          | 'datasetId'
          | 'difficulty'
          | 'kind'
          | 'solutionSql'
          | 'expectedResult'
          | 'orderMatters'
        >
      }
  > {
    const user = auth.getUserOrFail()
    const data = await request.validateUsing(exerciseValidator)

    const dataset = await Dataset.visibleTo(user.id).where('id', data.datasetId).first()
    if (!dataset) {
      return { error: { datasetId: ['Escolha um dataset válido'] } }
    }

    let expectedResult: string | null = null
    if (data.kind === 'gabarito') {
      const key = await this.buildAnswerKey(dataset, data.solutionSql!)
      if ('error' in key) {
        return { error: { solutionSql: [`Sua solução não rodou: ${key.error}`] } }
      }
      expectedResult = JSON.stringify(key.expected)
    }

    return {
      values: {
        title: data.title,
        statement: data.statement,
        datasetId: dataset.id,
        difficulty: data.difficulty,
        kind: data.kind,
        solutionSql: data.kind === 'gabarito' ? data.solutionSql! : null,
        expectedResult,
        orderMatters: data.kind === 'gabarito' ? (data.orderMatters ?? false) : false,
      },
    }
  }

  private backWithErrors({ session, response }: HttpContext, errors: Record<string, string[]>) {
    session.flashExcept(['_csrf', '_method'])
    session.flash('inputErrorsBag', errors)
    return response.redirect().back()
  }

  async index({ view, auth, request }: HttpContext) {
    const user = auth.user
    const difficulty = request.input('dificuldade')
    const kind = request.input('tipo')

    const exercises = await this.visibleExercises(user?.id)
      .if(difficulty in DIFFICULTIES, (q) => q.where('difficulty', difficulty))
      .if(kind in KINDS, (q) => q.where('kind', kind))
      .preload('dataset')
      .preload('user')
      .orderBy('createdAt', 'desc')

    const solvedIds = await solvedExerciseIds(user?.id)

    return view.render('pages/exercises/index', {
      exercises: exercises.map((e) => toExerciseCard(e, { userId: user?.id, solvedIds })),
      filters: { difficulty, kind },
      difficulties: DIFFICULTIES,
      kinds: KINDS,
      stats: { total: exercises.length, solved: solvedIds.size },
    })
  }

  async create({ view, auth, request }: HttpContext) {
    const user = auth.getUserOrFail()

    return view.render('pages/exercises/form', {
      exercise: null,
      datasets: await this.datasetOptions(user.id),
      selectedDatasetId: Number(request.input('dataset')) || null,
      limits: DATASET_LIMITS,
    })
  }

  async store(ctx: HttpContext) {
    const { session, response, auth } = ctx
    const result = await this.validateForm(ctx)
    if ('error' in result) return this.backWithErrors(ctx, result.error)

    const exercise = await Exercise.create({
      ...result.values,
      userId: auth.getUserOrFail().id,
    })

    session.flash('notification', {
      title: 'Exercício criado',
      message: 'Seu exercício já está disponível na lista.',
      status: 'success',
    })
    return response.redirect().toRoute('exercises.show', { id: exercise.id })
  }

  async show({ view, params, auth }: HttpContext) {
    const user = auth.user
    const exercise = await this.visibleExercises(user?.id)
      .where('id', params.id)
      .preload('dataset')
      .preload('user')
      .firstOrFail()

    const [lastAttempt, solved] = user
      ? await Promise.all([
          ExerciseAttempt.query()
            .where('exerciseId', exercise.id)
            .where('userId', user.id)
            .orderBy('createdAt', 'desc')
            .first(),
          ExerciseAttempt.query()
            .where('exerciseId', exercise.id)
            .where('userId', user.id)
            .where('correct', true)
            .first(),
        ])
      : [null, null]

    const expected: ExpectedResult | null = exercise.expectedResult
      ? JSON.parse(exercise.expectedResult)
      : null

    return view.render('pages/exercises/show', {
      exercise,
      dataset: exercise.dataset,
      isOwner: exercise.userId === user?.id,
      solved: !!solved,
      lastQuery: lastAttempt?.query ?? null,
      expectedShape: expected
        ? { columns: expected.columns.length, rows: expected.rows.length }
        : null,
      limits: DATASET_LIMITS,
    })
  }

  async edit({ view, params, auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const exercise = await this.findOwnedExercise(params.id, user.id)

    return view.render('pages/exercises/form', {
      exercise,
      datasets: await this.datasetOptions(user.id),
      selectedDatasetId: exercise.datasetId,
      limits: DATASET_LIMITS,
    })
  }

  async update(ctx: HttpContext) {
    const { params, auth, session, response } = ctx
    const exercise = await this.findOwnedExercise(params.id, auth.getUserOrFail().id)

    const result = await this.validateForm(ctx)
    if ('error' in result) return this.backWithErrors(ctx, result.error)

    exercise.merge(result.values)
    await exercise.save()

    await ExerciseAttempt.query().where('exerciseId', exercise.id).delete()

    session.flash('notification', {
      title: 'Exercício atualizado',
      message: 'As alterações foram salvas.',
      status: 'success',
    })
    return response.redirect().toRoute('exercises.show', { id: exercise.id })
  }

  async destroy({ params, auth, session, response }: HttpContext) {
    const exercise = await this.findOwnedExercise(params.id, auth.getUserOrFail().id)
    await exercise.delete()

    session.flash('notification', {
      title: 'Exercício excluído',
      message: `"${exercise.title}" foi removido.`,
      status: 'success',
    })
    return response.redirect().toRoute('exercises.index')
  }

  async attempt({ request, params, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const { query } = await request.validateUsing(attemptValidator)

    const exercise = await this.visibleExercises(user.id)
      .where('id', params.id)
      .preload('dataset')
      .firstOrFail()

    let result
    try {
      result = await runDatasetQuery(exercise.dataset, query)
    } catch (e) {
      if (e instanceof QueryError) return response.badRequest({ error: e.message })
      logger.error(e, 'Erro ao corrigir exercício')
      return response.internalServerError({ error: 'Erro inesperado ao executar a consulta' })
    }

    const grade =
      exercise.hasAnswerKey && exercise.expectedResult
        ? gradeResult(result, JSON.parse(exercise.expectedResult), Boolean(exercise.orderMatters))
        : ({ correct: true } as const)

    await ExerciseAttempt.create({
      exerciseId: exercise.id,
      userId: user.id,
      query,
      correct: grade.correct,
    })

    return response.ok({
      columns: result.columns,
      rows: result.rows,
      truncated: result.truncated,
      correct: grade.correct,
      reason: grade.correct ? null : grade.reason,
    })
  }

  async hint({ request, params, auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const { query } = await request.validateUsing(attemptValidator)

    const exercise = await this.visibleExercises(user.id)
      .where('id', params.id)
      .preload('dataset')
      .firstOrFail()

    const expected: ExpectedResult | null =
      exercise.hasAnswerKey && exercise.expectedResult ? JSON.parse(exercise.expectedResult) : null

    let problem: string
    try {
      const result = await runDatasetQuery(exercise.dataset, query)
      const grade = expected
        ? gradeResult(result, expected, Boolean(exercise.orderMatters))
        : ({ correct: true } as const)

      if (grade.correct) {
        return response.ok({
          hint: 'Sua consulta já está certa! Clique em "Verificar resposta" para registrar.',
        })
      }
      problem = `A consulta rodou, mas o resultado não bate com o gabarito: ${grade.reason}`
    } catch (e) {
      if (!(e instanceof QueryError)) throw e
      problem = `Erro do DuckDB: ${e.message}`
    }

    try {
      const hint = await askForHint({
        statement: exercise.statement,
        difficulty: exercise.difficultyLabel,
        columns: exercise.dataset.columns,
        studentQuery: query,
        problem,
        expected,
        referenceQuery: exercise.solutionSql,
      })
      return response.ok({ hint })
    } catch (e) {
      if (e instanceof HintUnavailableError) {
        return response.serviceUnavailable({ error: e.message })
      }
      throw e
    }
  }
}
