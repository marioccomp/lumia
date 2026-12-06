import type Dataset from '#models/dataset'
import storage from '#services/storage/index'
import app from '@adonisjs/core/services/app'
import { DuckDBInstance, StatementType, type DuckDBConnection } from '@duckdb/node-api'
import { createWriteStream } from 'node:fs'
import { access, mkdir, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'

export const QUERY_LIMITS = {
  maxRows: 1000,
  timeoutMs: 5000,
} as const

export type QueryResult = {
  columns: string[]
  rows: unknown[][]
  truncated: boolean
}

export class QueryError extends Error {}

const cacheDir = () => app.tmpPath('datasets', 'cache')

async function localParquet(dataset: Dataset) {
  await mkdir(cacheDir(), { recursive: true })
  const file = path.join(cacheDir(), dataset.storageKey.replaceAll('/', '_'))

  try {
    await access(file)
    return file
  } catch {}

  const partial = `${file}.${randomUUID()}.part`
  try {
    await pipeline(await storage.getStream(dataset.storageKey), createWriteStream(partial))
    await rename(partial, file)
  } finally {
    await rm(partial, { force: true })
  }
  return file
}

export async function forgetDatasetCache(dataset: Dataset) {
  await rm(path.join(cacheDir(), dataset.storageKey.replaceAll('/', '_')), { force: true })
}

async function assertSingleSelect(connection: DuckDBConnection, sql: string) {
  let extracted
  try {
    extracted = await connection.extractStatements(sql)
  } catch (e) {
    throw new QueryError((e as Error).message)
  }

  if (extracted.count !== 1) {
    throw new QueryError('Envie apenas um comando por vez')
  }

  let prepared
  try {
    prepared = await extracted.prepare(0)
  } catch (e) {
    throw new QueryError((e as Error).message)
  }

  if (prepared.statementType !== StatementType.SELECT) {
    throw new QueryError('Apenas consultas SELECT são permitidas')
  }
}

export async function runDatasetQuery(
  dataset: Dataset,
  sql: string,
  { maxRows = QUERY_LIMITS.maxRows, timeoutMs = QUERY_LIMITS.timeoutMs } = {}
): Promise<QueryResult> {
  const parquet = await localParquet(dataset)

  const instance = await DuckDBInstance.create(':memory:')
  const connection = await instance.connect()
  let timer: NodeJS.Timeout | undefined
  let timedOut = false

  try {
    await connection.run(
      `CREATE TABLE dataset AS SELECT * FROM read_parquet('${parquet.replaceAll("'", "''")}')`
    )
    await connection.run('SET enable_external_access = false')
    await connection.run('SET lock_configuration = true')

    await assertSingleSelect(connection, sql)

    timer = setTimeout(() => {
      timedOut = true
      connection.interrupt()
    }, timeoutMs)

    const reader = await connection.streamAndReadUntil(sql, maxRows + 1)
    const rows = reader.getRowsJson()

    return {
      columns: reader.columnNames(),
      rows: rows.slice(0, maxRows),
      truncated: rows.length > maxRows,
    }
  } catch (e) {
    if (timedOut) {
      throw new QueryError(`A consulta passou do limite de ${timeoutMs / 1000}s e foi cancelada`)
    }
    if (e instanceof QueryError) throw e
    throw new QueryError((e as Error).message)
  } finally {
    clearTimeout(timer)
    connection.closeSync()
    instance.closeSync()
  }
}
