import type Dataset from '#models/dataset'

export default function toDatasetCard(dataset: Dataset, userId?: number) {
  return {
    id: dataset.id,
    name: dataset.name,
    description: dataset.description,
    format: dataset.format,
    visibility: dataset.visibility,
    rowCount: dataset.rowCount ?? 0,
    columns: dataset.columns,
    sizeLabel: dataset.sizeLabel,
    exercisesCount: Number(dataset.$extras.exercises_count ?? 0),
    author: dataset.user.fullName ?? 'Comunidade',
    isOwner: dataset.userId === userId,
    postedAt: dataset.createdAt?.toRelative() ?? '',
  }
}
