import type { QueryResult } from '#services/datasets/query_runner'

export type ExpectedResult = Pick<QueryResult, 'columns' | 'rows'>

export type GradeResult = { correct: true } | { correct: false; reason: string }

function normalizeCell(value: unknown): string | null {
  if (value === null || value === undefined) return null

  const asNumber = typeof value === 'number' ? value : Number(value)
  if (typeof value !== 'boolean' && value !== '' && Number.isFinite(asNumber)) {
    return `n:${Math.round(asNumber * 1e6) / 1e6}`
  }

  return typeof value === 'object' ? `j:${JSON.stringify(value)}` : `s:${String(value)}`
}

function normalizeRows(rows: unknown[][], orderMatters: boolean) {
  const keys = rows.map((row) => JSON.stringify(row.map(normalizeCell)))
  return orderMatters ? keys : keys.sort()
}

export function gradeResult(
  actual: QueryResult,
  expected: ExpectedResult,
  orderMatters: boolean
): GradeResult {
  if (actual.truncated) {
    return {
      correct: false,
      reason: 'Sua consulta devolveu linhas demais. Revise os filtros ou a agregação.',
    }
  }

  if (actual.columns.length !== expected.columns.length) {
    return {
      correct: false,
      reason: `O resultado esperado tem ${expected.columns.length} coluna(s); o seu tem ${actual.columns.length}.`,
    }
  }

  if (actual.rows.length !== expected.rows.length) {
    return {
      correct: false,
      reason: `O resultado esperado tem ${expected.rows.length} linha(s); o seu tem ${actual.rows.length}.`,
    }
  }

  const got = normalizeRows(actual.rows, orderMatters)
  const want = normalizeRows(expected.rows, orderMatters)

  if (got.every((row, i) => row === want[i])) {
    return { correct: true }
  }

  if (orderMatters) {
    const gotSorted = [...got].sort()
    const wantSorted = [...want].sort()
    if (gotSorted.every((row, i) => row === wantSorted[i])) {
      return { correct: false, reason: 'Os valores estão certos, mas a ordem das linhas não.' }
    }
  }

  return {
    correct: false,
    reason: 'A quantidade de linhas e colunas bate, mas alguns valores são diferentes.',
  }
}
