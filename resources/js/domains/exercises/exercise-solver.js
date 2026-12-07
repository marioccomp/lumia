import { createSqlEditor, postJson, renderGrid, runDatasetQuery } from '../datasets/query.js'

export default function exerciseSolver() {
  let editor = null
  let grid = null

  return {
    exerciseId: null,
    datasetId: null,
    hasAnswerKey: true,

    loading: false,
    error: null,
    feedback: null,
    solved: false,
    result: null,

    hint: null,
    hintLoading: false,
    hintError: null,

    init() {
      const data = this.$el.dataset
      this.exerciseId = data.exerciseId
      this.datasetId = data.datasetId
      this.hasAnswerKey = data.hasAnswerKey === 'true'
      this.solved = data.solved === 'true'

      editor = createSqlEditor(this.$refs.editor, {
        doc: data.initialQuery || '-- Escreva sua consulta aqui\nSELECT *\nFROM dataset\nLIMIT 10',
        columns: JSON.parse(data.columns),
      })
    },

    query() {
      return editor.state.doc.toString()
    },

    show({ columns, rows, truncated }) {
      grid = renderGrid(this.$refs.result, grid, columns, rows)
      this.result = { rows: rows.length, columns: columns.length, truncated }
    },

    async run() {
      await this.request(async () => {
        this.show(await runDatasetQuery(this.datasetId, this.query()))
      })
    },

    async verify() {
      await this.request(async () => {
        const data = await postJson(`/exercicios/${this.exerciseId}/tentativas`, {
          query: this.query(),
        })
        this.show(data)
        this.feedback = { correct: data.correct, reason: data.reason }

        if (data.correct && !this.solved) {
          this.solved = true
          this.$store.notify.show(
            this.hasAnswerKey ? 'Resposta correta!' : 'Exercício concluído',
            this.hasAnswerKey
              ? 'Seu resultado bate com o gabarito.'
              : 'Sua consulta rodou sem erros.',
            'success'
          )
        }
      })
    },

    get canAskHint() {
      return Boolean(this.error || (this.feedback && !this.feedback.correct))
    },

    async askHint() {
      if (this.hintLoading) return
      this.hintLoading = true
      this.hintError = null
      try {
        const data = await postJson(`/exercicios/${this.exerciseId}/dica`, { query: this.query() })
        this.hint = data.hint
      } catch (e) {
        this.hintError = e.message
      } finally {
        this.hintLoading = false
      }
    },

    async request(fn) {
      if (this.loading) return
      this.loading = true
      this.error = null
      this.feedback = null
      this.hint = null
      this.hintError = null
      try {
        await fn()
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
  }
}
