import { createSqlEditor, renderGrid, runDatasetQuery } from '../datasets/query.js'

const DEFAULT_SOLUTION = 'SELECT *\nFROM dataset\nLIMIT 10'

export default function exerciseForm() {
  let editor = null
  let previewGrid = null
  let solutionGrid = null

  return {
    datasets: [],
    datasetId: '',
    kind: 'gabarito',
    difficulty: 'facil',

    preview: { loading: false, error: null },
    test: { loading: false, error: null, done: false, rows: 0, columns: 0, truncated: false },

    init() {
      const initial = JSON.parse(this.$el.dataset.initial)
      this.datasets = JSON.parse(this.$el.dataset.datasets)
      this.datasetId = initial.datasetId ? String(initial.datasetId) : ''
      this.kind = initial.kind
      this.difficulty = initial.difficulty

      this.mountEditor(initial.solutionSql || DEFAULT_SOLUTION)

      this.$watch('datasetId', () => {
        this.mountEditor(editor.state.doc.toString())
        this.test.done = false
        this.loadPreview()
      })

      if (this.datasetId) this.loadPreview()
    },

    get selected() {
      return this.datasets.find((d) => String(d.id) === this.datasetId) ?? null
    },

    mountEditor(doc) {
      editor?.destroy()
      this.$refs.solution.value = doc
      editor = createSqlEditor(this.$refs.editor, {
        doc,
        columns: this.selected?.columns ?? [],
        onChange: (value) => {
          this.$refs.solution.value = value
          this.test.done = false
        },
      })
    },

    async loadPreview() {
      if (!this.selected) return
      this.preview = { loading: true, error: null }
      try {
        const { columns, rows } = await runDatasetQuery(
          this.datasetId,
          'SELECT * FROM dataset LIMIT 10'
        )
        previewGrid = renderGrid(this.$refs.previewGrid, previewGrid, columns, rows)
      } catch (e) {
        this.preview.error = e.message
      } finally {
        this.preview.loading = false
      }
    },

    async testSolution() {
      if (!this.selected) {
        this.test = { ...this.test, error: 'Escolha um dataset primeiro', done: false }
        return
      }
      this.test = { ...this.test, loading: true, error: null, done: false }
      try {
        const { columns, rows, truncated } = await runDatasetQuery(
          this.datasetId,
          editor.state.doc.toString()
        )
        solutionGrid = renderGrid(this.$refs.solutionGrid, solutionGrid, columns, rows)
        this.test = {
          loading: false,
          error: null,
          done: true,
          rows: rows.length,
          columns: columns.length,
          truncated,
        }
      } catch (e) {
        this.test = { ...this.test, loading: false, error: e.message }
      }
    },
  }
}
