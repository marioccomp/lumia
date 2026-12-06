import { createSqlEditor, renderGrid, runDatasetQuery } from './query.js'

const FIRST_ROWS = 'SELECT *\nFROM dataset\nLIMIT 10'

export default function datasetExplorer() {
  let editor = null
  let grid = null

  return {
    datasetId: null,
    loading: false,
    error: null,
    result: null,

    init() {
      this.datasetId = this.$el.dataset.id
      editor = createSqlEditor(this.$refs.editor, {
        doc: FIRST_ROWS,
        columns: JSON.parse(this.$el.dataset.columns),
      })
      this.run()
    },

    useExample(sql) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: sql } })
      this.run()
    },

    async run() {
      if (this.loading) return
      this.loading = true
      this.error = null
      const started = performance.now()
      try {
        const { columns, rows, truncated } = await runDatasetQuery(
          this.datasetId,
          editor.state.doc.toString()
        )
        grid = renderGrid(this.$refs.result, grid, columns, rows)
        this.result = {
          rows: rows.length,
          columns: columns.length,
          truncated,
          ms: Math.round(performance.now() - started),
        }
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
  }
}
