// import type { HttpContext } from '@adonisjs/core/http'

import Dataset from '#models/dataset'
import storage from '#services/storage/index'
import { createDatasetValidator } from '#validators/dataset'
import type { HttpContext } from '@adonisjs/core/http'
import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { type DuckDBConnection, DuckDBInstance } from '@duckdb/node-api'
import { stat } from 'node:fs/promises'
import logger from '@adonisjs/core/services/logger'
import { executeQueryValidator } from '#validators/query'
import toDatasetCard from '#services/datasets/to_dataset_card'
import { QUERY_LIMITS, QueryError, runDatasetQuery } from '#services/datasets/query_runner'

const readers = {
  csv: 'read_csv',
  json: 'read_json_auto',
  parquet: 'read_parquet',
}

export default class DatasetsController {
  async create({ view, request }: HttpContext) {
    return view.render('pages/datasets/create', {
      fromExercise: request.input('from') === 'exercicio',
    })
  }

  private findVisibleDataset(id: number, userId?: number) {
    return Dataset.visibleTo(userId).where('id', id).firstOrFail()
  }

  async show({ view, params, auth }: HttpContext) {
    const user = auth.user
    const dataset = await Dataset.visibleTo(user?.id)
      .where('id', params.id)
      .preload('user')
      .preload('exercises', (q) => q.orderBy('createdAt', 'desc').limit(6))
      .withCount('exercises')
      .firstOrFail()

    return view.render('pages/datasets/show', {
      dataset,
      isOwner: dataset.userId === user?.id,
      exercisesCount: Number(dataset.$extras.exercises_count ?? 0),
      limits: { maxRows: QUERY_LIMITS.maxRows, timeoutSeconds: QUERY_LIMITS.timeoutMs / 1000 },
    })
  }

  async list({ view, auth, request }: HttpContext) {
    const user = auth.user
    const onlyMine = !!user && request.input('aba') === 'meus'
    const search = String(request.input('q') ?? '').trim()

    const datasets = await Dataset.visibleTo(user?.id)
      .if(onlyMine, (q) => q.where('userId', user!.id))
      .if(search, (q) =>
        q.where((sub) =>
          sub.whereLike('name', `%${search}%`).orWhereLike('description', `%${search}%`)
        )
      )
      .preload('user')
      .withCount('exercises')
      .orderBy('createdAt', 'desc')

    return view.render('pages/datasets/list', {
      datasets: datasets.map((d) => toDatasetCard(d, user?.id)),
      onlyMine,
      search,
    })
  }

  async execute({ request, params, response, auth }: HttpContext) {
    const { query } = await request.validateUsing(executeQueryValidator)

    const dataset = await this.findVisibleDataset(params.id, auth.getUserOrFail().id)

    try {
      const { columns, rows, truncated } = await runDatasetQuery(dataset, query)
      return response.ok({ columns, rows, truncated })
    } catch (e) {
      if (e instanceof QueryError) {
        return response.badRequest({ error: e.message })
      }
      logger.error(e, 'Erro na execucao da query')
      return response.internalServerError({ error: 'Erro inesperado ao executar a consulta' })
    }
  }

  async store({ auth, request, response, session }: HttpContext) {
    const { file, ...data } = await request.validateUsing(createDatasetValidator)
    let instance: DuckDBInstance | undefined
    let connection: DuckDBConnection | undefined
    let saida: string | undefined
    try {
      instance = await DuckDBInstance.create(':memory:')
      connection = await instance.connect()

      const entrada = file.tmpPath!
      const reader = readers[file.extname as keyof typeof readers]
      saida = `${file.tmpPath}.parquet`

      await connection.run(
        `COPY (SELECT * FROM ${reader}('${entrada}')) TO '${saida}' (FORMAT PARQUET)`
      )

      const describe = await connection.runAndReadAll(
        `SELECT column_name, column_type FROM (DESCRIBE SELECT * FROM read_parquet('${saida}'))`
      )

      logger.info(describe, 'Aqui eh o describe')

      const columns = describe.getRowObjectsJson().map((row) => ({
        name: String(row.column_name),
        type: String(row.column_type),
      }))

      logger.info(columns, 'Aqui sao as columns')
      const count = await connection.runAndReadAll(
        `SELECT count(*) AS total FROM read_parquet('${saida}')`
      )

      logger.info(count, 'aqui eh o count')

      const rowCount = Number(count.getRowObjectsJS()[0].total)

      const user = auth.getUserOrFail()

      const key = `${user.id}/datasets/${randomUUID()}.parquet`

      await storage.put(key, createReadStream(saida), 'application/vnd.apache.parquet')

      const { size } = await stat(saida)

      const dataset = await Dataset.create({
        name: data.name,
        storageKey: key,
        description: data.description,
        sizeBytes: size,
        userId: user.id,
        originalFilename: file.clientName,
        format: file.extname!,
        visibility: data.visibility,
        schema: JSON.stringify(columns),
        rowCount: rowCount,
      })
      session.flash('success', 'Dataset enviado com sucesso')

      if (request.input('from') === 'exercicio') {
        return response.redirect().toRoute('exercises.create', {}, { qs: { dataset: dataset.id } })
      }
      return response.redirect().toRoute('dataset.show', { id: dataset.id })
    } catch (e) {
      logger.error(e, 'erro no dataset upload')
      session.flash('error', 'Erro no upload do dataset')
      return response.redirect().back()
    } finally {
      connection?.closeSync()
      instance?.closeSync()
    }
  }
}
