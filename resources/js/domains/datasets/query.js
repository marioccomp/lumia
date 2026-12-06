import { EditorView, basicSetup } from 'codemirror'
import { sql } from '@codemirror/lang-sql'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { Grid } from 'gridjs'
import { http } from '../../lib/http.js'

export async function postJson(url, body) {
  const response = await http(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.error ?? data.errors?.[0]?.message ?? 'Erro ao executar a consulta')
  }
  return data
}

export function runDatasetQuery(datasetId, query) {
  return postJson(`/dataset/${datasetId}/query`, { query })
}

export function renderGrid(el, grid, columns, rows) {
  if (!grid) {
    grid = new Grid({ columns, data: rows, sort: true, pagination: { limit: 10 } })
    grid.render(el)
    return grid
  }
  grid.updateConfig({ columns, data: rows }).forceRender()
  return grid
}

const editorTheme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--surface)',
    color: 'var(--foreground)',
    fontSize: '13.5px',
  },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
    lineHeight: '1.6',
  },
  '.cm-content': { caretColor: 'var(--primary)', padding: '10px 0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--primary)' },
  '.cm-gutters': {
    backgroundColor: 'var(--surface)',
    color: 'var(--muted-foreground)',
    border: 'none',
    borderRight: '1px solid var(--border)',
  },
  '.cm-activeLine': { backgroundColor: 'var(--sql-active-line)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--sql-active-line)', color: 'var(--foreground)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection':
    { backgroundColor: 'var(--sql-selection)' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
    backgroundColor: 'var(--sql-selection)',
    outline: 'none',
  },
  '.cm-foldPlaceholder': {
    backgroundColor: 'var(--card)',
    border: '1px solid var(--border)',
    color: 'var(--muted-foreground)',
  },
  '.cm-tooltip': {
    backgroundColor: 'var(--card)',
    color: 'var(--foreground)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    overflow: 'hidden',
  },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    backgroundColor: 'var(--primary)',
    color: 'var(--primary-foreground)',
  },
  '.cm-completionDetail': { color: 'var(--muted-foreground)' },
})

const sqlHighlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: 'var(--sql-keyword)', fontWeight: '600' },
  { tag: [t.string, t.special(t.string)], color: 'var(--sql-string)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--sql-number)' },
  { tag: [t.lineComment, t.blockComment, t.comment], color: 'var(--sql-comment)', fontStyle: 'italic' },
  { tag: [t.typeName, t.standard(t.name)], color: 'var(--sql-type)' },
  { tag: [t.name, t.propertyName, t.variableName], color: 'var(--foreground)' },
  { tag: [t.operator, t.punctuation, t.paren, t.bracket], color: 'var(--muted-foreground)' },
])

export function createSqlEditor(parent, { doc, columns = [], onChange } = {}) {
  return new EditorView({
    doc,
    parent,
    extensions: [
      basicSetup,
      editorTheme,
      syntaxHighlighting(sqlHighlight),
      sql({
        schema: { dataset: columns.map((c) => c.name) },
        defaultTable: 'dataset',
        upperCaseKeywords: true,
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChange?.(update.state.doc.toString())
      }),
    ],
  })
}
